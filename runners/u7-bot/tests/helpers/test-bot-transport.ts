import { AsyncLocalStorage } from 'node:async_hooks';
import { ConsoleLogger, TEST_SCHOOL, type U7App } from '@u7-scl/assembly';
import { InProcEventBus } from 'dmg-core/app';
import type { Api } from 'grammy';
import type { BotContext } from '../../src/context';
import type {
  U7BotActor,
  U7BotUiAppResolve,
} from '../../src/core/u7-bot-app-meta';
import type { U7BotController } from '../../src/core/u7-bot-controller';
import { U7BotUiApp } from '../../src/core/ui-app';
import { BotTransport } from '../../src/infra/bot-transport';
import type {
  BotSession,
  CommandUpdate,
  DialogResponse,
  DialogState,
  KeyboardDescription,
} from '../../src/legacy-ui';
import { mdRaw } from '../../src/shared/markdown';
import type { TestApp } from './test-app';

/** Администратор мира `core-education` (tg 1005) — uuid админа бота, проверяется при сборке uiApp. */
const WORLD_ADMIN_UUID = '55555555-5555-5555-5555-555555555555';

// ── Записи вызовов мок-Api ──

export interface SentMessage {
  telegramId: number;
  messageId: number;
  text: string;
  keyboard?: KeyboardDescription;
}

export interface EditedMessage {
  telegramId: number;
  messageId: number;
  text: string;
  keyboard?: KeyboardDescription;
}

/** Ответ на нажатие (`answerCallbackQuery`): `text` — alert, без текста — тихое подтверждение. */
export interface CallbackAnswer {
  telegramId: number;
  text?: string;
}

interface RawReplyMarkup {
  inline_keyboard: Array<
    Array<{ text: string; callback_data?: string; url?: string }>
  >;
}

/**
 * Мок Grammy Api — записывает вызовы sendMessage / editMessageText в массивы,
 * возвращает инкрементальный message_id (как реальный Telegram).
 *
 * Уровень Api = «что увидел Telegram»: сюда транспорт рендерит реплики
 * (с заголовком вида 🔔/ℹ️/⚠️ — единая таблица ФР-5) и экраны (со штампами
 * `:~<seq36>` в кодах кнопок). E2E-сценарии нажимают кнопки, взяв
 * отштампованный код из клавиатуры предыдущего экрана — как реальный клиент.
 */
export class RecordingBotApi {
  readonly sentMessages: SentMessage[] = [];
  readonly editedMessages: EditedMessage[] = [];
  #nextMessageId = 1;

  reset(): void {
    this.sentMessages.length = 0;
    this.editedMessages.length = 0;
    this.#nextMessageId = 1;
  }

  async sendMessage(
    telegramId: number,
    text: string,
    other?: { reply_markup?: RawReplyMarkup; parse_mode?: 'MarkdownV2' },
  ): Promise<{ message_id: number }> {
    const messageId = this.#nextMessageId++;
    this.sentMessages.push({
      telegramId,
      messageId,
      text,
      keyboard: this.#toKeyboard(other?.reply_markup),
    });
    return { message_id: messageId };
  }

  async editMessageText(
    telegramId: number,
    messageId: number,
    text: string,
    other?: { reply_markup?: RawReplyMarkup; parse_mode?: 'MarkdownV2' },
  ): Promise<{ message_id: number }> {
    this.editedMessages.push({
      telegramId,
      messageId,
      text,
      keyboard: this.#toKeyboard(other?.reply_markup),
    });
    return { message_id: messageId };
  }

  /** Мягкий кик: banChatMember + unbanChatMember. */
  async banChatMember(
    _chatId: string | number,
    _telegramId: number,
    _other?: { until_date?: number },
  ): Promise<true> {
    return true;
  }

  async unbanChatMember(
    _chatId: string | number,
    _telegramId: number,
  ): Promise<true> {
    return true;
  }

  #toKeyboard(markup?: RawReplyMarkup): KeyboardDescription | undefined {
    if (!markup) return undefined;
    return {
      rows: markup.inline_keyboard.map((row) =>
        row.map((btn) => ({
          text: btn.text,
          code: btn.callback_data ?? '',
          url: btn.url,
        })),
      ),
      isMultiple: false,
    };
  }
}

/** Кнопка экрана-заглушки `/start` стенда (код — «сырой», без штампа). */
interface StandStartButton {
  text: string;
  code: string;
}

/** Единственная инертная кнопка: нужна, чтобы у экрана был штамп `:~seq36`. */
const DEFAULT_START_BUTTONS: StandStartButton[] = [
  { text: 'Стенд', code: 'stand:noop:open' },
];

/**
 * uiApp тестового стенда: `/start` — открывалка экрана — reopen диалога
 * `app/menu` и экран «стенд» с кнопками `startButtons`. Заглушка нужна, пока
 * `press`/`pressRaw` требуют открытый экран со штампом; в проде `/start`
 * обслуживает беседа `dmg-ui`.
 */
class StandUiApp extends U7BotUiApp {
  readonly #startButtons: StandStartButton[];

  constructor(
    controllers: U7BotController[],
    startButtons: StandStartButton[] = DEFAULT_START_BUTTONS,
  ) {
    super(controllers);
    this.#startButtons = startButtons;
  }

  override async handleCommand(
    update: CommandUpdate,
    tgId: number,
    session: BotSession,
  ): Promise<DialogResponse | null> {
    if (update.command !== 'start') {
      return super.handleCommand(update, tgId, session);
    }
    this.enterDialog(session, tgId, this.menuPath, 'reopen');
    return {
      screen: {
        text: mdRaw('Стенд'),
        keyboard: {
          rows: this.#startButtons.map((b) => [{ ...b }]),
          isMultiple: false,
        },
      },
    };
  }
}

/**
 * Честный тестовый стенд: реальный BotTransport + мок-Api + реальная
 * сессионная мапа + реальный U7BotUiApp.
 *
 * DialogResponse захватывается на границе uiApp (обёртки handle*): транспорт
 * рендерит ответ сам, восстановление из Api-вызовов теряло бы notify/
 * awaitInput/release и путало реплику с экраном. Api-записи при этом
 * остаются доступными для проактивных сценариев (сообщения другим адресатам)
 * и для проверки штампов/ретира — «что увидел Telegram».
 */
export class TestBotTransport {
  readonly api = new RecordingBotApi();
  readonly uiApp: StandUiApp;
  readonly transport: BotTransport;
  /** Ответы на нажатия (`answerCallbackQuery`) — alert-ы и подтверждения. */
  readonly answers: CallbackAnswer[] = [];
  /**
   * Приёмник ответа текущего апдейта: слот привязан к цепочке вызова
   * (`AsyncLocalStorage`), поэтому параллельные апдейты не путают ответы.
   */
  readonly #slot = new AsyncLocalStorage<{ response: DialogResponse | null }>();
  /** Последний выданный update_id: каждый вызов обработчика — новый апдейт. */
  #updateSeq = 0;
  /** Последний апдейт и сессия до него — для повторной доставки (`redeliver`). */
  #lastUpdate?: {
    ctx: BotContext;
    fn: () => Promise<void>;
    sessionBefore?: BotSession;
  };

  constructor(
    apiApp: U7App['apiApp'],
    actorResolver: (tgId: number) => Promise<U7BotActor | null>,
    controllers: U7BotController[],
    opts: {
      eventBus?: U7BotUiAppResolve['eventBus'];
      /** Резолвер `Caller` приложения — субъект команд DMG из stories (`dispatchUc`). */
      callers?: U7BotUiAppResolve['callers'];
      /** Кнопки экрана `/start` стенда (по умолчанию — одна инертная). */
      startButtons?: StandStartButton[];
    } = {},
  ) {
    this.uiApp = new StandUiApp(controllers, opts.startButtons);
    this.transport = new BotTransport(this.uiApp, this.api as unknown as Api);
    this.uiApp.init(
      {
        // Общая с apiApp шина — события модулей (напр. questionnaire:start)
        // долетают до подписок стори (как в бою: create-ui-app + main.ts)
        eventBus: opts.eventBus ?? new InProcEventBus(new ConsoleLogger()),
        actorResolver,
        appApi: apiApp,
        botAdminUuid: WORLD_ADMIN_UUID,
        school: TEST_SCHOOL,
        callers: opts.callers ?? {
          resolve: async () => {
            throw new Error('TestBotTransport: резолвер Caller не передан');
          },
        },
      },
      this.transport,
    );
    // Подписки стори на доменные события (в бою вызывается в main.ts)
    this.uiApp.subscribeEvents();
    this.#captureResponses();
  }

  /** Сбрасывает записи Api и ответы на нажатия (изоляция тестов). */
  reset(): void {
    this.api.reset();
    this.answers.length = 0;
  }

  // ── Доступ к сессиям (e2e: ассерты диалога, эмуляция рестарта) ──

  /**
   * Активный диалог пользователя (path/seq/input) — для e2e-ассертов
   * «диалог переключился в стори», «ввод захвачен».
   */
  dialogOf(tgId: number): Readonly<DialogState> | undefined {
    return this.transport.dialogOf(tgId);
  }

  /**
   * Эмуляция рестарта сервиса: сессии BotTransport живут в памяти
   * процесса и теряются при перезапуске.
   */
  dropSession(tgId: number): void {
    sessionsOf(this.transport).delete(tgId);
  }

  // ── Фабрика мок-контекста ──

  /**
   * Создаёт мок Grammy-контекста, привязанный к сессии из sessionMap.
   * Повторные вызовы для одного tgId возвращают одну и ту же сессию.
   */
  makeBotContext(
    tgId: number,
    opts: {
      callbackData?: string;
      text?: string;
      /** Отправитель: имя и ник в Telegram (по умолчанию — «Test», без ника). */
      from?: { first_name?: string; username?: string };
    } = {},
  ): BotContext {
    return {
      from: {
        id: tgId,
        first_name: opts.from?.first_name ?? 'Test',
        ...(opts.from?.username !== undefined
          ? { username: opts.from.username }
          : {}),
        is_bot: false,
      },
      chat: { id: tgId, type: 'private' },
      reply: async () => ({ message_id: 0 }),
      answerCallbackQuery: async (other?: { text?: string }) => {
        this.answers.push({
          telegramId: tgId,
          ...(other?.text !== undefined ? { text: other.text } : {}),
        });
        return true;
      },
      callbackQuery:
        opts.callbackData !== undefined
          ? { data: opts.callbackData }
          : undefined,
      message: opts.text !== undefined ? { text: opts.text } : undefined,
    } as unknown as BotContext;
  }

  // ── Обработчики (маршруты main.ts) ──

  /** /start — команда: заглушка стенда открывает экран (`StandUiApp`). */
  async handleStart(ctx: BotContext): Promise<DialogResponse> {
    return this.#command(ctx, '/start');
  }

  /** /cancel — команда. */
  async handleCancel(ctx: BotContext): Promise<DialogResponse> {
    return this.#command(ctx, '/cancel');
  }

  /** Произвольная слэш-команда текстом. */
  async handleCommand(ctx: BotContext, text: string): Promise<DialogResponse> {
    return this.#command(ctx, text);
  }

  /**
   * Нажатие кнопки. Код должен быть отштампован транспорт (:~seq36) —
   * берите его из клавиатуры предыдущего экрана (api.sentMessages /
   * .editedMessages), как это делает реальный клиент.
   */
  async handleCallback(ctx: BotContext): Promise<DialogResponse> {
    return this.#run(ctx, () => this.transport.handleCallback(ctx));
  }

  /** Текстовый ввод в ожидающий диалог (awaitInput). */
  async handleMessage(ctx: BotContext): Promise<DialogResponse> {
    return this.#run(ctx, () => this.transport.handleMessage(ctx));
  }

  /** Нажатие кнопки с последнего экрана по фрагменту текста (код — из клавиатуры). */
  async press(tgId: number, textContains: string): Promise<DialogResponse> {
    return this.handleCallback(
      this.makeBotContext(tgId, {
        callbackData: pressedCode(this, tgId, textContains),
      }),
    );
  }

  /** Нажатие готового сырого кода: штампуется актуальным штампом экрана. */
  async pressRaw(tgId: number, rawCode: string): Promise<DialogResponse> {
    return this.handleCallback(
      this.makeBotContext(tgId, {
        callbackData: stampedCode(this, tgId, rawCode),
      }),
    );
  }

  /** Текст без «/» (ввод в ожидающий диалог или подсказка). */
  async sendText(tgId: number, text: string): Promise<DialogResponse> {
    return this.handleMessage(this.makeBotContext(tgId, { text }));
  }

  /** update_id последнего апдейта (`tg:<update_id>` — его correlationId). */
  get lastUpdateId(): number {
    return this.#updateSeq;
  }

  /**
   * Повторная доставка последнего апдейта — тот же контекст и `update_id`
   * (Telegram не дождался ответа). `sessionLost` — процесс упал после
   * исполнения апдейта, но до сохранения сессии: она возвращается к
   * состоянию до апдейта, и повтор проходит сверку штампа.
   */
  async redeliver(
    opts: { sessionLost?: boolean } = {},
  ): Promise<DialogResponse> {
    const last = this.#lastUpdate;
    if (!last) throw new Error('Апдейтов ещё не было');
    const tgId = last.ctx.from?.id;
    if (opts.sessionLost && tgId !== undefined && last.sessionBefore) {
      sessionsOf(this.transport).set(tgId, structuredClone(last.sessionBefore));
    }
    return this.#deliver(last.fn);
  }

  // ── Внутреннее ──

  /** Команда: подставляет текст в конверт и идёт через transport.handleCommand. */
  async #command(ctx: BotContext, text: string): Promise<DialogResponse> {
    (ctx as { message: unknown }).message = { text };
    return this.#run(ctx, () => this.transport.handleCommand(ctx));
  }

  /**
   * Обёртки на экземпляре uiApp: транспорт вызывает uiApp.handle* —
   * перехватываем возвращённый DialogResponse (последний за #run).
   */
  #captureResponses(): void {
    const ui = this.uiApp as unknown as Record<
      string,
      (...args: never[]) => Promise<DialogResponse | null>
    >;
    for (const key of ['handleCommand', 'handleCallback', 'handleMessage']) {
      const original = ui[key]?.bind(this.uiApp);
      if (!original) continue;
      ui[key] = async (...args: never[]) => {
        const response = await original(...args);
        const slot = this.#slot.getStore();
        if (slot) slot.response = response;
        return response;
      };
    }
  }

  /**
   * Запускает обработчик транспорта и возвращает DialogResponse,
   * захваченный на границе uiApp (полная форма: screen + notify +
   * awaitInput/release). {} — ответа не было (тихий пропуск).
   *
   * Каждый вызов — новый апдейт Telegram: мок-контекст получает свежий
   * `update_id` (контексты переиспользуются между нажатиями).
   */
  async #run(
    ctx: BotContext,
    fn: () => Promise<void>,
  ): Promise<DialogResponse> {
    (ctx as { update: unknown }).update = { update_id: ++this.#updateSeq };
    const tgId = ctx.from?.id;
    const session =
      tgId === undefined ? undefined : sessionsOf(this.transport).get(tgId);
    this.#lastUpdate = {
      ctx,
      fn,
      sessionBefore: session && structuredClone(session),
    };
    return this.#deliver(fn);
  }

  async #deliver(fn: () => Promise<void>): Promise<DialogResponse> {
    const slot: { response: DialogResponse | null } = { response: null };
    await this.#slot.run(slot, fn);
    return slot.response ?? {};
  }
}

/**
 * Создаёт TestBotTransport из TestApp (стандартные фикстуры).
 * Использует общую с apiApp шину событий — проактивные сценарии работают.
 */
export function createTestBotTransport(
  app: TestApp,
  controllers: U7BotController[],
  opts: { startButtons?: StandStartButton[] } = {},
): TestBotTransport {
  return new TestBotTransport(
    app.apiApp,
    (tgId) => app.userByTelegramId(tgId),
    controllers,
    {
      eventBus: app.eventBus,
      callers: app.callers,
      ...(opts.startButtons ? { startButtons: opts.startButtons } : {}),
    },
  );
}

// ── Хелперы отштампованных нажатий (integration/e2e) ──

/**
 * Приватная мапа сессий BotTransport — тестовый доступ для dropSession,
 * повторной доставки и снимка сессии апдейта (обход private как в #captureResponses: стенд уже работает
 * с внутренностями транспорта через приведение типов).
 */
function sessionsOf(transport: BotTransport): Map<number, BotSession> {
  return (transport as unknown as { sessions: Map<number, BotSession> })
    .sessions;
}

/** Экран в хронологии отображения: sent или edit (text + keyboard). */
interface ScreenRecord {
  text: string;
  keyboard?: KeyboardDescription;
}

/**
 * Экраны пользователя в порядке отображения (новые первее).
 *
 * Api-записи ведут два массива (sent/edited); edit рендерит СУЩЕСТВУЮЩЕЕ
 * сообщение (messageId оригинала), поэтому хронология восстанавливается
 * так: sent-ы по порядку, каждый edit — сразу за своим sent. Простая
 * склейка [...edited, ...sent] даёт неверный порядок, когда edit-экраны
 * (drill-down одной стори — seq не растёт, рендер edit'ом) чередуются
 * с send-экранами (смена стори).
 */
export function screensNewFirst(
  transport: TestBotTransport,
  tgId: number,
): ScreenRecord[] {
  const editsByMessageId = new Map<number, ScreenRecord[]>();
  for (const e of transport.api.editedMessages) {
    if (e.telegramId !== tgId) continue;
    const list = editsByMessageId.get(e.messageId) ?? [];
    list.push(e);
    editsByMessageId.set(e.messageId, list);
  }
  const merged: ScreenRecord[] = [];
  for (const s of transport.api.sentMessages) {
    if (s.telegramId !== tgId) continue;
    merged.push(s);
    merged.push(...(editsByMessageId.get(s.messageId) ?? []));
  }
  return merged.reverse();
}

/**
 * Отштампованный код кнопки с последнего экрана пользователя (Api-запись).
 * Перед нажатием экран должен быть открыт (/start или предыдущая кнопка).
 */
export function pressedCode(
  transport: TestBotTransport,
  tgId: number,
  textContains: string,
): string {
  for (const screen of screensNewFirst(transport, tgId)) {
    const btn = screen.keyboard?.rows
      .flat()
      .find((b) => b.text.includes(textContains));
    if (btn) return btn.code;
  }
  throw new Error(
    `Кнопка «${textContains}» не найдена на экранах ${tgId} ` +
      `(перед нажатием открой экран через /start или кнопку).`,
  );
}

/**
 * Штамп текущего экрана пользователя (последний сегмент `:~seq36`).
 * Транспорт валидирует штамп на входе — крафтовый код прямого вызова
 * стори должен нести актуальный штамп открытого экрана.
 */
export function currentStamp(
  transport: TestBotTransport,
  tgId: number,
): string {
  for (const screen of screensNewFirst(transport, tgId)) {
    const btn = screen.keyboard?.rows.flat()[0];
    if (!btn) continue;
    const stamp = btn.code.split(':').pop();
    if (stamp?.startsWith('~')) return stamp;
  }
  throw new Error(`Нет открытого экрана у ${tgId} — сначала /start`);
}

/**
 * Сырой код, отштампованный актуальным штампом экрана — для прямых
 * вызовов стори через транспорт (integration): коды с UUID, созданными
 * в тесте, неоткуда взять с экрана — штампуем вручную.
 */
export function stampedCode(
  transport: TestBotTransport,
  tgId: number,
  rawCode: string,
): string {
  return `${rawCode}:${currentStamp(transport, tgId)}`;
}
