import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { type Identified, ok } from 'dmg-core';
import type { AddressJson } from 'dmg-ui';
import { Communities, Conversations } from 'dmg-ui/chat-ui';
import {
  ApiAppDispatch,
  type PersonPlaces,
  UiNotifier,
  UiServer,
} from 'dmg-ui/server';
import { TelegramMessenger, TelegramUpdates } from 'dmg-ui/tg-bot';
import { LoggedUiObserver } from './logged-ui-observer';
import { OPEN_SCHOOL_COMMUNITY } from './open-school-bot.community';
import {
  OPEN_SCHOOL_BOT_ENTRY_POINTS,
  OPEN_SCHOOL_BOT_LOCALE,
  OPEN_SCHOOL_BOT_TEXTS,
} from './open-school-bot.const';
import type { OpenSchoolBotSpec } from './open-school-bot.types';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';
import { OpenSchoolBotCodes } from './open-school-bot-codes';
import { OpenSchoolBotViews } from './open-school-bot-views';
import { OpenSchoolCommunity } from './open-school-community';
import { TelegramGuests } from './telegram-guests';
import { TelegramPeople } from './telegram-people';

/**
 * Узел бота платформы: сервер UI над приложением, беседы мессенджера, приём
 * апдейтов, регистрация гостя до приёма и уведомления по событиям приложения
 * (`start` подписывает, `close` отписывает). Не знает ни сети, ни библиотеки:
 * порт Bot API приходит параметром.
 */
export class OpenSchoolBot {
  private readonly conversations: Conversations<Identified>;
  private readonly telegram: TelegramUpdates;
  private readonly guests: TelegramGuests;
  private readonly notifier: UiNotifier<Identified>;
  private stopNotifier: (() => void) | undefined;
  private readonly logger: OpenSchoolBotSpec['logger'];

  constructor(spec: OpenSchoolBotSpec) {
    const { app, school, api, logger } = spec;
    this.logger = logger;
    const channel = OpenSchoolBotUiAppDef.channel;
    const people = new TelegramPeople(app.callers, channel);
    const dispatch = new ApiAppDispatch(app.apiApp);
    const context = { bus: app.eventBus, logger };
    const server = new UiServer({
      set: OpenSchoolUiSetDef,
      dispatch,
      context,
    });
    const places: PersonPlaces = {
      place: async () => ({
        locale: OPEN_SCHOOL_BOT_LOCALE,
        timeZone: school.timeZone,
      }),
    };
    const messenger = new TelegramMessenger({ api, logger });
    const codes = OpenSchoolBotCodes.of(school);
    const observer = spec.observer ?? new LoggedUiObserver(logger);
    const callers = {
      resolve: async (
        uuid: string,
        trace: Parameters<typeof app.callers.resolve>[1],
      ) => ok(await app.callers.resolve(uuid, trace)),
    };
    this.conversations = new Conversations({
      app: OpenSchoolBotUiAppDef,
      codes,
      server,
      views: OpenSchoolBotViews.of(),
      observer,
      messenger,
      store: spec.store,
      logger,
      people: (sender) => people.uuidOf(sender),
      peers: (uuid) => people.peerOf(uuid),
      callers,
      places,
      texts: OPEN_SCHOOL_BOT_TEXTS,
      ...(spec.requestIds !== undefined ? { requestIds: spec.requestIds } : {}),
      ...(spec.epochs !== undefined ? { epochs: spec.epochs } : {}),
      ...(spec.exits !== undefined ? { exits: spec.exits } : {}),
      ...(spec.links !== undefined ? { links: spec.links } : {}),
    });
    this.notifier = new UiNotifier({
      app: OpenSchoolBotUiAppDef,
      codes,
      dispatch,
      callers,
      delivery: this.conversations,
      observer,
      context,
    });
    const handle = String(school.communityGroup.id);
    const group = new OpenSchoolCommunity(handle, people);
    const communities = new Communities({
      app: OpenSchoolBotUiAppDef,
      community: OPEN_SCHOOL_COMMUNITY,
      messenger,
      dispatch,
      context,
      people: (member) => group.people(member),
      members: (person) => group.members(person),
      keys: (handle) => group.keyOf(handle),
      handles: (key) => group.handleOf(key),
    });
    this.telegram = new TelegramUpdates({
      conversations: this.conversations,
      messenger,
      logger,
      entryPoints: OPEN_SCHOOL_BOT_ENTRY_POINTS,
      bot: spec.bot,
      communities,
    });
    this.guests = new TelegramGuests({
      api: app.apiApp,
      callers: app.callers,
      botAdminUuid: spec.botAdminUuid,
      channel,
      logger,
      community: handle,
      bot: spec.bot,
    });
  }

  /** Подписывает уведомления на события приложения; повторный вызов ничего не делает. */
  start(): void {
    if (this.stopNotifier !== undefined) return;
    this.stopNotifier = this.notifier.start();
  }

  /** Один апдейт Telegram: регистрация гостя, затем приём; не бросает, сбой — запись без данных. */
  async receive(update: unknown): Promise<void> {
    try {
      await this.guests.register(update);
      await this.telegram.receive(update);
    } catch (error) {
      this.logger.error('OpenSchoolBot', 'сбой приёма апдейта', {
        error: error instanceof Error ? error.name : typeof error,
      });
    }
  }

  /**
   * Вход моста перехода: хаб собеседнику без апдейта (`id` — id сигнала,
   * повтор отсеивается). Гостя не регистрирует: человек пришёл из старого
   * механизма. Не бросает, сбой — запись без данных.
   */
  async enter(peer: string, id: string): Promise<void> {
    try {
      await this.conversations.receive({
        id,
        peer,
        sender: peer,
        kind: 'enter',
        entry: 'start',
      });
    } catch (error) {
      this.logger.error('OpenSchoolBot', 'сбой входа в беседу', {
        error: error instanceof Error ? error.name : typeof error,
      });
    }
  }

  /**
   * Вход моста перехода по адресу (D-UI-127): беседа открывает экран адреса
   * (`id` — id сигнала, повтор отсеивается); разбор адреса и отказ «Ссылка не
   * найдена» — у беседы. Не бросает, сбой — запись без данных.
   */
  async open(peer: string, id: string, address: AddressJson): Promise<void> {
    try {
      await this.conversations.receive({
        id,
        peer,
        sender: peer,
        kind: 'open',
        address,
      });
    } catch (error) {
      this.logger.error('OpenSchoolBot', 'сбой открытия экрана в беседе', {
        error: error instanceof Error ? error.name : typeof error,
      });
    }
  }

  /** Разрешается, когда беседы обработали всё принятое. */
  async settled(): Promise<void> {
    await this.conversations.settled();
  }

  /** Отписывает уведомления и закрывает беседы; безопасно без `start` и повторно. */
  async close(): Promise<void> {
    this.stopNotifier?.();
    this.stopNotifier = undefined;
    await this.conversations.close();
  }
}
