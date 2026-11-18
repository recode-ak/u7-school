import { TEST_SCHOOL } from '@u7-scl/app';
import { OpenSchoolCodes, OpenSchoolUiSetDef } from '@u7-scl/ui';
import { type Identified, ok, UserCaller } from 'dmg-core';
import { MemoryLogger, testTrace } from 'dmg-core/testing';
import { Conversations, MemoryConversationStore } from 'dmg-ui/chat-ui';
import { ApiAppDispatch, type PersonPlaces, UiServer } from 'dmg-ui/server';
import { MemoryUiObserver } from 'dmg-ui/testing';
import { TelegramMessenger, TelegramUpdates } from 'dmg-ui/tg-bot';
import {
  type BotApiCall,
  type BotChatLine,
  MemoryBotApi,
  TestUpdates,
} from 'dmg-ui/tg-bot/testing';
import { OpenSchoolBotAppDef } from '../../src/ui/bot/open-school-bot.app';
import { OPEN_SCHOOL_BOT_ENTRY_POINTS } from '../../src/ui/bot/open-school-bot.const';
import { openSchoolBotViews } from '../../src/ui/bot/open-school-bot.views';
import type { WorldDefinition } from '../worlds';
import { createTestApp, type TestApp } from './test-app';

/** id самого бота (`getMe`): не совпадает с telegramId людей миров. */
const BOT = 7350009000;

/**
 * Собеседник беседы мира: его чат в подставном порту Bot API и нажатия
 * кнопок по подписи на живом месте (последнее сообщение с кнопкой-ссылкой
 * беседы).
 */
export class UiChatPerson {
  constructor(
    private readonly world: UiChatWorld,
    readonly chat: number,
  ) {}

  /** Текст или команда в личный чат с ботом. */
  say(text: string): Promise<void> {
    return this.world.receiveText(this.chat, text);
  }

  /** Сообщения чата глазами собеседника. */
  lines(): readonly BotChatLine[] {
    return this.world.api.chat(this.chat);
  }

  /** Живое место — последнее сообщение с нажимаемой кнопкой. */
  place(): BotChatLine {
    const line = this.lines().findLast((l) =>
      l.keyboard.flat().some((button) => 'callback_data' in button),
    );
    if (line === undefined) throw new Error('живого места нет');
    return line;
  }

  /** Подписи кнопок живого места. */
  labels(): string[] {
    return this.place().keyboard.flatMap((row) =>
      row.map((button) => button.text),
    );
  }

  /** Нажатие кнопки `label` живого места; возвращает сообщение нажатия. */
  async press(label: string): Promise<BotChatLine> {
    const line = this.place();
    const button = line.keyboard
      .flat()
      .find((b) => b.text === label && 'callback_data' in b);
    if (button === undefined || !('callback_data' in button)) {
      throw new Error(`нет кнопки «${label}» в живом месте`);
    }
    await this.world.receivePress(
      this.chat,
      button.callback_data,
      line.message_id,
    );
    return line;
  }

  /** Вызовы порта в этот чат, кроме ответов на нажатия и команд меню. */
  calls(): BotApiCall[] {
    return this.world.api.journal.filter(
      (call) =>
        call.method !== 'answerCallbackQuery' &&
        call.method !== 'setMyCommands' &&
        call.params.chat_id === this.chat,
    );
  }
}

/**
 * Мир сценария UI на порте Bot API: боевая сборка приложения над
 * фикстурами мира (`createTestApp`), сервер UI с `ApiAppDispatch`, узел
 * бесед приложения `openSchoolBot` на `MemoryBotApi` и приём апдейтов
 * `TelegramUpdates`. Личность — telegramId отправителя, человек — боевым
 * резолвером приложения; место — зона школы. `requestId` и эпохи ссылок —
 * счётчики (channel-package.md §8); остальные порты — тестовые.
 */
export class UiChatWorld {
  readonly api = new MemoryBotApi();
  readonly logger = new MemoryLogger();
  readonly observer = new MemoryUiObserver();
  private readonly updates = new TestUpdates();
  private readonly conversations: Conversations<Identified>;
  private readonly telegram: TelegramUpdates;
  private requests = 0;
  private epochs = 0;

  private constructor(readonly app: TestApp) {
    const context = { bus: app.eventBus, logger: this.logger };
    const server = new UiServer({
      set: OpenSchoolUiSetDef,
      dispatch: new ApiAppDispatch(app.apiApp),
      context,
    });
    const messenger = new TelegramMessenger({
      api: this.api,
      logger: this.logger,
    });
    const places: PersonPlaces = {
      place: async () => ({ locale: 'ru-RU', timeZone: TEST_SCHOOL.timeZone }),
    };
    this.conversations = new Conversations({
      app: OpenSchoolBotAppDef,
      codes: OpenSchoolCodes.of(TEST_SCHOOL),
      server,
      views: openSchoolBotViews,
      observer: this.observer,
      messenger,
      store: new MemoryConversationStore(),
      logger: this.logger,
      people: (sender) => this.personOf(sender),
      peers: (uuid) => this.peerOf(uuid),
      callers: {
        resolve: async (uuid, trace) =>
          ok(await app.callers.resolve(uuid, trace)),
      },
      places,
      requestIds: () => {
        this.requests += 1;
        return `r-${this.requests}`;
      },
      epochs: () => {
        this.epochs += 1;
        return `e${String(this.epochs).padStart(4, '0')}`;
      },
    });
    this.telegram = new TelegramUpdates({
      conversations: this.conversations,
      messenger,
      logger: this.logger,
      entryPoints: OPEN_SCHOOL_BOT_ENTRY_POINTS,
      bot: BOT,
    });
  }

  /** Мир над временной копией фикстур мира `world` (по умолчанию `core-education`). */
  static async create(
    tag: string,
    world?: string | WorldDefinition,
  ): Promise<UiChatWorld> {
    return new UiChatWorld(await createTestApp(tag, world));
  }

  /** Собеседник с личным чатом `telegramId`. */
  person(telegramId: number): UiChatPerson {
    return new UiChatPerson(this, telegramId);
  }

  async receiveText(chat: number, text: string): Promise<void> {
    await this.telegram.receive(this.updates.text(chat, text));
    await this.conversations.settled();
  }

  async receivePress(
    chat: number,
    data: string,
    messageId: number,
  ): Promise<void> {
    await this.telegram.receive(this.updates.press(chat, data, messageId));
    await this.conversations.settled();
  }

  async cleanup(): Promise<void> {
    await this.conversations.close();
    await this.app.cleanup();
  }

  /** Отправитель Telegram → uuid человека фикстуры; гость — `undefined`. */
  private async personOf(sender: string): Promise<string | undefined> {
    const caller = await this.app.callers.resolveByTelegramId(
      Number(sender),
      testTrace(),
    );
    return caller instanceof UserCaller ? caller.user.uuid : undefined;
  }

  /** uuid человека → его личный чат (telegramId). */
  private async peerOf(uuid: string): Promise<string | undefined> {
    const caller = await this.app.callers.resolve(uuid, testTrace());
    return caller instanceof UserCaller
      ? String(caller.user.view().telegramId)
      : undefined;
  }
}
