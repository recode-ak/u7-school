import { TEST_SCHOOL } from '@u7-scl/assembly';
import { MemoryLogger } from 'dmg-core/testing';
import { TelegramLinks } from 'dmg-ui/tg-bot';
import {
  type BotChatLine,
  MemoryBotApi,
  TestUpdates,
} from 'dmg-ui/tg-bot/testing';
import { Bot } from 'grammy';
import type { Update, UserFromGetMe } from 'grammy/types';
import {
  createDevPersonaPanel,
  type DevPersonaPanel,
} from '../../scripts/dev-persona';
import { TransitionBridge } from '../../src/bridge/transition-bridge';
import type { BotContext } from '../../src/context';
import type { U7BotUiApp } from '../../src/core/ui-app';
import { createUiApp } from '../../src/create-ui-app';
import { BotTransport } from '../../src/infra/bot-transport';
import { JsonBotSessionRepo } from '../../src/infra/json-bot-session-repo';
import type { BotSession, DialogState } from '../../src/legacy-ui';
import { FileConversationStore } from '../../src/ui/file-conversation-store';
import { FileLinkStore } from '../../src/ui/file-link-store';
import { GrammyBotApi } from '../../src/ui/grammy-bot-api';
import { OpenSchoolBot } from '../../src/ui/open-school-bot';
import {
  OPEN_SCHOOL_BOT_CONVERSATIONS,
  OPEN_SCHOOL_BOT_LINKS,
} from '../../src/ui/open-school-bot.const';
import type { WorldDefinition } from '../worlds';
import { createTestApp, type TestApp } from './test-app';

/** Бот-админ мира `core-education`: от его имени регистрируются гости. */
const BOT_ADMIN_UUID = 'ae00f3f6-1392-4b98-b178-41c27e794b7f';

const BOT_INFO: UserFromGetMe = {
  // Тот же id, что у `TestUpdates` (`botAdded`/`botRemoved`): иначе `my_chat_member` — чужой бот.
  id: 7_350_007_777,
  is_bot: true,
  first_name: 'Open School',
  username: 'open_school_test_bot',
  can_join_groups: true,
  can_read_all_group_messages: false,
  supports_inline_queries: false,
  can_connect_to_business: false,
  has_main_web_app: false,
  has_topics_enabled: false,
  allows_users_to_create_topics: false,
};

/** Что переживает перезапуск: приложение, Telegram (журнал и счётчики) и лог. */
type WorldParts = {
  readonly app: TestApp;
  readonly api: MemoryBotApi;
  readonly updates: TestUpdates;
  readonly logger: MemoryLogger;
  /** dev-чат подмены личности; нет — без подмены. */
  readonly dev?: number;
};

/** Собранный процесс бота: умирает при перезапуске. */
type BotProcess = {
  readonly bot: Bot<BotContext>;
  readonly transport: BotTransport;
  readonly openSchool: OpenSchoolBot;
  readonly uiApp: U7BotUiApp;
};

/** `callback_data` кнопки `label` сообщения. */
export function buttonData(line: BotChatLine, label: string): string {
  const found = line.keyboard
    .flat()
    .find((b) => b.text === label && 'callback_data' in b);
  if (found === undefined || !('callback_data' in found)) {
    throw new Error(`нет кнопки «${label}»`);
  }
  return found.callback_data;
}

/** Человек мира: его личный чат с ботом. */
export class BridgePerson {
  constructor(
    private readonly world: BridgeWorld,
    readonly chat: number,
  ) {}

  say(text: string): Promise<void> {
    return this.world.receive(this.world.updates.text(this.chat, text));
  }

  /** Нажатие кнопки `label` последнего сообщения, где она нажимаема; возвращает это сообщение. */
  async press(label: string): Promise<BotChatLine> {
    const line = this.lines().findLast((l) =>
      l.keyboard.flat().some((b) => b.text === label && 'callback_data' in b),
    );
    if (line === undefined) throw new Error(`нет кнопки «${label}» в чате`);
    await this.tap(buttonData(line, label), line.message_id);
    return line;
  }

  /** Нажатие с заданными данными на сообщении `messageId`. */
  tap(data: string, messageId: number): Promise<void> {
    return this.world.receive(
      this.world.updates.press(this.chat, data, messageId),
    );
  }

  /** Нажатие этого человека на сообщении `messageId` группы `group`. */
  tapInGroup(group: number, data: string, messageId: number): Promise<void> {
    const update = this.world.updates.press(this.chat, data, messageId);
    const message = {
      ...update.callback_query.message,
      chat: { id: group, type: 'supergroup', title: 'Группа' },
    };
    return this.world.receive({
      ...update,
      callback_query: { ...update.callback_query, message },
    });
  }

  /**
   * Нажатие кнопки `label`, чья правка сообщения задержана до `release`:
   * разрешается, когда правка уже в журнале; `done` — конец нажатия.
   */
  async pressHeld(label: string): Promise<{
    readonly done: Promise<BotChatLine>;
    readonly release: () => void;
  }> {
    const release = this.world.api.holdOn('editMessageText');
    const line = this.lines().findLast((l) =>
      l.keyboard.flat().some((b) => b.text === label && 'callback_data' in b),
    );
    const done = this.press(label);
    await this.world.api.reached((journal) =>
      journal.some(
        (c) =>
          c.method === 'editMessageText' &&
          c.params.message_id === line?.message_id,
      ),
    );
    return { done, release };
  }

  lines(): readonly BotChatLine[] {
    return this.world.api.chat(this.chat);
  }

  last(): BotChatLine {
    const line = this.lines().at(-1);
    if (line === undefined) throw new Error('чат пуст');
    return line;
  }
}

/**
 * Боевая сборка моста на grammy с подменённым транспортом: оба
 * механизма пишут в один `MemoryBotApi`, апдейт — `bot.handleUpdate`.
 * Сессии старого — `JsonBotSessionRepo`, беседы — файлы, всё в `dbDir` мира.
 * Перезапуск — пересборка процесса на тех же файлах и том же Telegram.
 */
export class BridgeWorld {
  private constructor(
    private readonly parts: WorldParts,
    private readonly running: BotProcess,
  ) {}

  /**
   * Мир над временной копией фикстур (`world` — по умолчанию `core-education`);
   * `dev` — чат подмены личности; `clock` — управляемые часы (`world.app.clock`),
   * старт с якоря мира, если `startAt` не задан.
   */
  static async create(
    tag: string,
    options: {
      readonly dev?: number;
      readonly world?: string | WorldDefinition;
      readonly clock?: { readonly startAt?: number | Date };
    } = {},
  ): Promise<BridgeWorld> {
    const parts: WorldParts = {
      app:
        options.clock === undefined
          ? await createTestApp(tag, options.world)
          : await createTestApp(tag, options.world, {
              clock: options.clock,
            }),
      api: new MemoryBotApi(),
      updates: new TestUpdates(),
      logger: new MemoryLogger(),
      ...(options.dev !== undefined ? { dev: options.dev } : {}),
    };
    return new BridgeWorld(parts, await BridgeWorld.start(parts));
  }

  /** Приложение мира: диспетчер UC и шина событий над фикстурами. */
  get app(): TestApp {
    return this.parts.app;
  }

  get api(): MemoryBotApi {
    return this.parts.api;
  }

  get updates(): TestUpdates {
    return this.parts.updates;
  }

  get logger(): MemoryLogger {
    return this.parts.logger;
  }

  /** Каталог данных мира (`DB_DIR` бота). */
  get dbDir(): string {
    return this.parts.app.fixtures.dbDir;
  }

  /** Каталог снимков бесед. */
  get conversations(): string {
    return `${this.dbDir}/${OPEN_SCHOOL_BOT_CONVERSATIONS}`;
  }

  person(chat: number): BridgePerson {
    return new BridgePerson(this, chat);
  }

  /** Диалог старой сессии человека. */
  dialogOf(tgId: number): Readonly<DialogState> | undefined {
    return this.running.transport.dialogOf(tgId);
  }

  /** Текст последнего ответа на нажатие. */
  lastAnswer(): string | undefined {
    const call = this.api.journal.findLast(
      (c) => c.method === 'answerCallbackQuery',
    );
    return call?.method === 'answerCallbackQuery'
      ? call.params.text
      : undefined;
  }

  /** Апдейт боту; беседы не дожидаемся. */
  async send(update: unknown): Promise<void> {
    await this.running.bot.handleUpdate(update as Update);
  }

  /** Апдейт боту и всё, что беседы приняли. */
  async receive(update: unknown): Promise<void> {
    await this.send(update);
    await this.running.openSchool.settled();
  }

  /**
   * Экран старого механизма из прошлой жизни бота: сообщение с одной кнопкой
   * (код со штампом `seq`) и сессия с этим экраном в файле. Виден после перезапуска.
   */
  async plantLegacyScreen(
    tgId: number,
    dialog: { readonly path: string; readonly seq: number },
    button: { readonly text: string; readonly code: string },
  ): Promise<{ readonly line: BotChatLine; readonly data: string }> {
    const data = `${button.code}:~${dialog.seq.toString(36)}`;
    const text = 'Экран прошлой жизни бота';
    await this.api.sendMessage({
      chat_id: tgId,
      text,
      reply_markup: {
        inline_keyboard: [[{ text: button.text, callback_data: data }]],
      },
    });
    const line = this.person(tgId).last();
    await this.saveSession(tgId, {
      dialog: { path: dialog.path, seq: dialog.seq },
      screen: {
        messageId: line.message_id,
        ownerSeq: dialog.seq,
        text,
        keyboard: { rows: [[button]], isMultiple: false },
      },
    });
    return { line, data };
  }

  /** Запись сессии старого механизма в файл; видна после перезапуска. */
  async saveSession(tgId: number, session: BotSession): Promise<void> {
    await BridgeWorld.sessions(this.parts).save(tgId, session);
  }

  /** Перезапуск процесса: те же файлы, тот же Telegram. */
  async restart(): Promise<BridgeWorld> {
    await this.stop();
    return new BridgeWorld(this.parts, await BridgeWorld.start(this.parts));
  }

  async cleanup(): Promise<void> {
    await this.stop();
    await this.parts.app.cleanup();
  }

  private async stop(): Promise<void> {
    this.running.uiApp.stop();
    await this.running.openSchool.close();
  }

  private static sessions(parts: WorldParts): JsonBotSessionRepo {
    const dir = `${parts.app.fixtures.dbDir}/bot`;
    return new JsonBotSessionRepo(
      `${dir}/sessions.json`,
      `${dir}/short-ids.json`,
    );
  }

  /** Сборка процесса в порядке боевой: мост, uiApp, транспорт, беседы, диспетчер, маршруты. */
  private static async start(parts: WorldParts): Promise<BotProcess> {
    const { app, api, logger } = parts;
    const bot = BridgeWorld.bot(api);
    const panel: DevPersonaPanel | undefined =
      parts.dev === undefined ? undefined : createDevPersonaPanel(parts.dev);
    const bridge = new TransitionBridge();
    const bundle = await createUiApp(
      { ...app, school: TEST_SCHOOL },
      {
        botAdminUuid: BOT_ADMIN_UUID,
        schoolController: bridge.schoolController,
        streamController: bridge.streamController,
        courseController: bridge.courseController,
        peerReviewController: bridge.peerReviewController,
        learningController: bridge.learningController,
        mentorController: bridge.mentorController,
      },
    );
    const transport = new BotTransport(
      bundle.uiApp,
      panel ? panel.wrapApi(bot.api) : bot.api,
      BridgeWorld.sessions(parts),
    );
    const grammyApi = new GrammyBotApi(bot.api);
    const openSchool = new OpenSchoolBot({
      app,
      school: TEST_SCHOOL,
      api: bridge.botApi(panel ? panel.wrapBotApi(grammyApi) : grammyApi),
      bot: BOT_INFO.id,
      store: new FileConversationStore(
        `${app.fixtures.dbDir}/${OPEN_SCHOOL_BOT_CONVERSATIONS}`,
      ),
      logger,
      botAdminUuid: BOT_ADMIN_UUID,
      exits: bridge.exits,
      links: {
        store: new FileLinkStore(
          `${app.fixtures.dbDir}/${OPEN_SCHOOL_BOT_LINKS}`,
        ),
        url: TelegramLinks.url(BOT_INFO.username),
      },
    });
    await transport.restore();
    bundle.uiApp.init(bundle.resolve, transport);
    bundle.uiApp.start();
    openSchool.start();
    bridge.install(bot, {
      legacy: transport,
      openSchool,
      communityChat: String(TEST_SCHOOL.communityGroup.id),
      studentChat: String(TEST_SCHOOL.studentGroup.id),
      logger,
      ...(panel ? { devPanel: panel } : {}),
    });
    return { bot, transport, openSchool, uiApp: bundle.uiApp };
  }

  /** Бот grammy, чей транспорт — `MemoryBotApi`: `api` и `api.raw` идут через тот же преобразователь. */
  private static bot(memory: MemoryBotApi): Bot<BotContext> {
    const bot = new Bot<BotContext>('1:TEST', { botInfo: BOT_INFO });
    const methods = memory as unknown as Record<
      string,
      ((payload: unknown) => Promise<unknown>) | undefined
    >;
    bot.api.config.use((_prev, method, payload) => {
      const call = methods[method];
      if (typeof call !== 'function') {
        throw new Error(`MemoryBotApi: нет метода ${method}`);
      }
      return call.call(memory, payload) as never;
    });
    return bot;
  }
}
