import { STUDENT_GROUP_KEY } from '@u7-scl/domain/stream/contract';
import { OpenSchoolUiSetDef } from '@u7-scl/ui';
import { type Identified, ok } from 'dmg-core';
import type { AddressJson } from 'dmg-ui';
import {
  type ChatCommunitySpec,
  Communities,
  type CommunitiesSpec,
  CommunityNotices,
  CommunityTopics,
  Conversations,
} from 'dmg-ui/chat-ui';
import {
  ApiAppDispatch,
  type PersonPlaces,
  UiNotifier,
  UiServer,
} from 'dmg-ui/server';
import {
  type BotApi,
  TelegramMenu,
  TelegramMessenger,
  TelegramUpdates,
} from 'dmg-ui/tg-bot';
import { GroupCommunity } from './group-community';
import { GroupStreamTopics } from './group-stream-topics';
import { LoggedUiObserver } from './logged-ui-observer';
import { OPEN_SCHOOL_COMMUNITY } from './open-school-bot.community';
import {
  OPEN_SCHOOL_BOT_ENTRY_POINTS,
  OPEN_SCHOOL_BOT_LOCALE,
  OPEN_SCHOOL_BOT_RESERVED_COMMANDS,
  OPEN_SCHOOL_BOT_TEXTS,
} from './open-school-bot.const';
import type { OpenSchoolBotSpec } from './open-school-bot.types';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';
import { OpenSchoolBotCodes } from './open-school-bot-codes';
import { OpenSchoolBotViews } from './open-school-bot-views';
import { OpenSchoolCommunities } from './open-school-communities';
import { OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY } from './open-school-student-group.community';
import { TelegramGuests } from './telegram-guests';
import { TelegramPeople } from './telegram-people';

/**
 * Порты перевода групп сообщества: ключ, handle, личность в обе стороны.
 * Имена свои — так их зовут классы групп; `CommunityPorts` пакета (`keys` и
 * `handles`) собирается из них в `communityOf`.
 */
type GroupPorts = {
  keyOf(handle: string): Promise<string | undefined>;
  handleOf(key: string): Promise<string | undefined>;
  people(member: string): Promise<string | undefined>;
  members(person: string): Promise<string | undefined>;
};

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
  private readonly communities: OpenSchoolCommunities;
  /** Что нужно каждому исполнителю сообщества, кроме манифеста и портов групп. */
  private readonly communityBase: Pick<
    CommunitiesSpec<Identified>,
    'messenger' | 'dispatch' | 'context'
  >;
  private stopNotifier: (() => void) | undefined;
  private readonly logger: OpenSchoolBotSpec['logger'];
  private readonly api: BotApi;

  constructor(spec: OpenSchoolBotSpec) {
    const { app, school, api, logger } = spec;
    this.logger = logger;
    this.api = api;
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
    const views = OpenSchoolBotViews.of();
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
      views,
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
    const handle = String(school.communityGroup.id);
    const studentGroup = String(school.studentGroup.id);
    if (handle === studentGroup) {
      throw new Error(
        'OpenSchoolBot: группа сообщества школы и группа студентов — один и тот же чат',
      );
    }
    const group = new GroupCommunity(handle, 'school', people);
    const students = new GroupCommunity(
      studentGroup,
      STUDENT_GROUP_KEY,
      people,
    );
    // Темы потоков в группе студентов: сообщения в тему и порт тем слота.
    const topics = new CommunityTopics({
      messenger,
      handles: (key) => students.handleOf(key),
      logger,
    });
    app.streamTopics.bind(new GroupStreamTopics(topics, studentGroup));
    this.notifier = new UiNotifier({
      app: OpenSchoolBotUiAppDef,
      codes,
      dispatch,
      callers,
      delivery: this.conversations,
      observer,
      context,
      places: new CommunityNotices({
        views,
        messenger,
        handles: (key) => students.handleOf(key),
        logger,
      }),
    });
    this.communityBase = { messenger, dispatch, context };
    this.communities = new OpenSchoolCommunities({
      school: this.communityOf(OPEN_SCHOOL_COMMUNITY, group),
      students: this.communityOf(OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY, students),
      studentGroup,
    });
    this.telegram = new TelegramUpdates({
      conversations: this.conversations,
      messenger,
      logger,
      entryPoints: OPEN_SCHOOL_BOT_ENTRY_POINTS,
      bot: spec.bot,
      communities: this.communities,
    });
    this.guests = new TelegramGuests({
      api: app.apiApp,
      callers: app.callers,
      botAdminUuid: spec.botAdminUuid,
      channel,
      logger,
      community: handle,
      studentGroup,
      bot: spec.bot,
    });
  }

  /** Исполнитель сообщества с портами перевода групп: манифест у каждого свой. */
  private communityOf(
    manifest: ChatCommunitySpec,
    ports: GroupPorts,
  ): Communities<Identified> {
    return new Communities({
      ...this.communityBase,
      app: OpenSchoolBotUiAppDef,
      community: manifest,
      people: (member) => ports.people(member),
      members: (person) => ports.members(person),
      keys: (one) => ports.keyOf(one),
      handles: (key) => ports.handleOf(key),
    });
  }

  /** Подписывает уведомления и реакции сообществ; повторный вызов ничего не делает. */
  start(): void {
    if (this.stopNotifier !== undefined) return;
    this.communities.start();
    this.stopNotifier = this.notifier.start();
  }

  /**
   * Публикует меню команд бота для личных чатов: точки `menu` приложения,
   * затем зарезервированные команды беседы. Не бросает: отказ и сбой порта
   * пакет пишет в лог без текста ошибки.
   */
  async publishMenu(): Promise<void> {
    await new TelegramMenu({
      api: this.api,
      logger: this.logger,
      app: OpenSchoolBotUiAppDef,
      entryPoints: OPEN_SCHOOL_BOT_ENTRY_POINTS,
      reserved: OPEN_SCHOOL_BOT_RESERVED_COMMANDS,
    }).publish();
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
   * Вход моста перехода: экран входа `start` собеседнику без апдейта (`id` — id сигнала,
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

  /** Отписывает уведомления и реакции сообществ и закрывает беседы; безопасно без `start` и повторно. */
  async close(): Promise<void> {
    this.stopNotifier?.();
    this.stopNotifier = undefined;
    this.communities.stop();
    await this.conversations.close();
  }
}
