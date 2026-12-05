import type {
  AnswerCallbackQueryParams,
  ApproveChatJoinRequestParams,
  BanChatMemberParams,
  BotApi,
  BotApiResult,
  CreateForumTopicParams,
  DeclineChatJoinRequestParams,
  DeleteForumTopicParams,
  EditForumTopicParams,
  EditMessageReplyMarkupParams,
  EditMessageTextParams,
  SendMessageParams,
  SetMyCommandsParams,
  UnbanChatMemberParams,
} from 'dmg-ui/tg-bot';
import type { Api, Composer } from 'grammy';
import type { BotContext } from '../src/context';
import { CORE_EDUCATION_WORLD } from '../tests/worlds/core-education';
import { extractDevPersonasFromWorld } from '../tests/worlds/dev-persona-loader';

/**
 * Dev-режим «театр одного актёра»: подмена личности на входе транспорта.
 *
 * Живёт в scripts/ (не в src-пути прод-бандла): main.ts подгружает модуль
 * динамически и только при DEV_TELEGRAM_ID вне production — прод-путь кода
 * подмены не содержит.
 *
 * Фикстуры моделируют виртуальный мир (потоки, студенты, менторы).
 * Ручная проверка всех ролей без второго аккаунта: апдейты с
 * DEV_TELEGRAM_ID получают from.id текущей персоны — домен видит
 * фикстурного пользователя; сессии персон раздельные (ключ — telegramId).
 * Исходящие проактивы персонам (приглашения кампаний и т.п.) редиректятся
 * в dev-чат, поэтому сквозные сценарии видны в одном окне чата:
 * ментор завершил студента → приглашение студенту прилетело тебе →
 * переключился на студента → написал отзыв.
 *
 * Переключение — командой /persona <ключ> прямо в чате, без рестарта.
 * Команда обрабатывается до транспорта и в домен не уходит.
 */

export interface DevPersona {
  /** Ключ команды: /persona andrey. */
  key: string;
  /** Имя в фикстурном мире (users.json). */
  name: string;
  /** Роль в мире — для списка и лога. */
  about: string;
  /** Фикстурный telegramId (подставляется в from.id). */
  telegramId: number;
}

/** Персонажи dev-мира. Инициализируются из продуктового мира core-education. */
export const DEV_PERSONAS: readonly DevPersona[] =
  extractDevPersonasFromWorld(CORE_EDUCATION_WORLD);

/** Переключатель персон: входящая подмена + исходящий редирект. */
export class DevPersonaSwitch {
  #current: DevPersona;
  readonly #personas: readonly DevPersona[];
  /** Фикстурные tg персон → dev-чат (исходящий редирект). */
  readonly redirects: ReadonlyMap<number, number>;

  constructor(
    readonly devTelegramId: number,
    personas: readonly DevPersona[] = DEV_PERSONAS,
  ) {
    this.#personas = personas;
    const first = personas[0];
    if (!first) throw new Error('DEV_PERSONAS пуст — некому подменять');
    this.#current = first;
    this.redirects = new Map(
      personas.map((p) => [p.telegramId, devTelegramId]),
    );
  }

  get current(): DevPersona {
    return this.#current;
  }

  /** Список персон (текущая роль + все ключи) — для лога и чата. */
  listText(): string {
    const lines = this.#personas.map(
      (p) => `• /persona ${p.key} — ${p.name}: ${p.about}`,
    );
    return `Текущая роль: ${this.#current.name} (${this.#current.about})\n${lines.join('\n')}`;
  }

  /**
   * /persona [ключ] — переключение роли; без аргумента — список.
   * null — текст не команда: пропустить в обычную обработку.
   */
  handleCommand(text: string): string | null {
    const trimmed = text.trim();
    if (trimmed !== '/persona' && !trimmed.startsWith('/persona ')) {
      return null;
    }
    const key = trimmed.split(/\s+/)[1];
    if (!key) return this.listText();
    const found = this.#personas.find((p) => p.key === key);
    if (!found) return `Не знаю роль «${key}».\n\n${this.listText()}`;
    this.#current = found;
    return `🎭 Теперь ты — ${found.name}: ${found.about}.\nВсе следующие сообщения — от его имени.`;
  }

  /** Подменить автора апдейта на текущую персону (вход в транспорт). */
  applyFrom(ctx: BotContext): void {
    if (ctx.from?.id === this.devTelegramId) {
      ctx.from.id = this.#current.telegramId;
    }
  }

  /**
   * Копия сырого апдейта для половины `dmg-ui`: у апдейта от dev-чата
   * автор и чат — текущая персона. Чужие апдейты и исходный объект не меняются.
   */
  substitute(update: unknown): unknown {
    const copy = structuredClone(update) as DevPersonaUpdate;
    const message = copy.message ?? copy.callback_query?.message;
    const from = copy.message?.from ?? copy.callback_query?.from;
    if (from?.id !== this.devTelegramId) return update;
    from.id = this.#current.telegramId;
    if (message?.chat) message.chat.id = this.#current.telegramId;
    return copy;
  }

  /**
   * Обёртка BotApi: любой вызов с chat_id фикстурной персоны уходит в
   * dev-чат. Первый аргумент всех адресных методов Bot API (sendMessage,
   * editMessageText, sendPhoto, deleteMessage, ...) — chat_id, поэтому
   * универсальная проверка покрывает их все: иначе edit* вызовы по tgId
   * персоны падают с «400: chat not found».
   * Прочие вызовы (группы, реальные пользователи) — без изменений.
   */
  wrapApi(api: Api): Api {
    const redirects = this.redirects;
    return new Proxy(api, {
      get(target, prop) {
        const value: unknown = Reflect.get(target, prop, target);
        if (typeof value !== 'function') return value;
        const fn = (value as (...a: unknown[]) => unknown).bind(target);
        return (...args: unknown[]) => {
          const [first, ...rest] = args;
          if (typeof first === 'number' && redirects.has(first)) {
            return fn(redirects.get(first), ...rest);
          }
          return fn(...args);
        };
      },
    });
  }
}

/** Часть сырого апдейта Telegram, которую подменяет `substitute`. */
type DevPersonaUpdate = {
  message?: { from?: { id: number }; chat?: { id: number } };
  callback_query?: {
    from?: { id: number };
    message?: { chat?: { id: number } };
  };
};

/**
 * Порт Bot API `dmg-ui` для dev-режима: адресные вызовы с chat_id персоны
 * уходят в dev-чат, прочие — как есть.
 */
export class DevPersonaBotApi implements BotApi {
  constructor(
    private readonly api: BotApi,
    private readonly redirects: ReadonlyMap<number, number>,
  ) {}

  sendMessage(params: SendMessageParams): Promise<BotApiResult<unknown>> {
    return this.api.sendMessage(this.redirected(params));
  }

  editMessageText(
    params: EditMessageTextParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.editMessageText(this.redirected(params));
  }

  editMessageReplyMarkup(
    params: EditMessageReplyMarkupParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.editMessageReplyMarkup(this.redirected(params));
  }

  answerCallbackQuery(
    params: AnswerCallbackQueryParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.answerCallbackQuery(params);
  }

  setMyCommands(params: SetMyCommandsParams): Promise<BotApiResult<unknown>> {
    return this.api.setMyCommands(params);
  }

  banChatMember(params: BanChatMemberParams): Promise<BotApiResult<unknown>> {
    return this.api.banChatMember(params);
  }

  unbanChatMember(
    params: UnbanChatMemberParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.unbanChatMember(params);
  }

  approveChatJoinRequest(
    params: ApproveChatJoinRequestParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.approveChatJoinRequest(params);
  }

  declineChatJoinRequest(
    params: DeclineChatJoinRequestParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.declineChatJoinRequest(params);
  }

  createForumTopic(
    params: CreateForumTopicParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.createForumTopic(params);
  }

  editForumTopic(params: EditForumTopicParams): Promise<BotApiResult<unknown>> {
    return this.api.editForumTopic(params);
  }

  deleteForumTopic(
    params: DeleteForumTopicParams,
  ): Promise<BotApiResult<unknown>> {
    return this.api.deleteForumTopic(params);
  }

  private redirected<P extends { chat_id?: unknown }>(params: P): P {
    const target =
      typeof params.chat_id === 'number'
        ? this.redirects.get(params.chat_id)
        : undefined;
    return target === undefined ? params : { ...params, chat_id: target };
  }
}

/** Ещё одна служебная команда dev-режима (например, `/clock`). */
export interface DevCommand {
  /** Ответ в dev-чат; `null` — текст не эта команда. */
  handleCommand(text: string): string | null;
}

/** Панель dev-режима — контракт точки подключения в main.ts. */
export interface DevPersonaPanel {
  /** Список персон (текущая роль + ключи) — для лога и приветствия. */
  listText(): string;
  /** Обёртка BotApi с редиректом проактивов персонам в dev-чат. */
  wrapApi(api: Api): Api;
  /** Копия сырого апдейта с подменой автора и чата — для половины `dmg-ui`. */
  substitute(update: unknown): unknown;
  /** Порт Bot API `dmg-ui` с редиректом ответов персонам в dev-чат. */
  wrapBotApi(api: BotApi): BotApi;
  /** Перехватчик /persona и команд dev-режима + подмена автора ДО транспорта. */
  installCommandInterceptor(bot: Composer<BotContext>): void;
}

/**
 * Точка входа dev-режима для main.ts: собирает переключатель персон
 * и всё, что нужно прод-скрипту для подключения (динамический импорт).
 */
export function createDevPersonaPanel(
  devTelegramId: number,
  commands: readonly DevCommand[] = [],
): DevPersonaPanel {
  const sw = new DevPersonaSwitch(devTelegramId);
  const handlers: readonly DevCommand[] = [sw, ...commands];
  return {
    listText: () => sw.listText(),
    wrapApi: (api) => sw.wrapApi(api),
    substitute: (update) => sw.substitute(update),
    wrapBotApi: (api) => new DevPersonaBotApi(api, sw.redirects),
    installCommandInterceptor(bot) {
      // Ответы команды — в реальный dev-чат (chat.id не подменяется);
      // прочие пользователи — без изменений.
      bot.use(async (ctx, next) => {
        if (ctx.from?.id !== devTelegramId) return next();
        const text = ctx.message?.text;
        if (text) {
          const reply = handlers.reduce<string | null>(
            (found, h) => found ?? h.handleCommand(text),
            null,
          );
          if (reply !== null) {
            await ctx.reply(reply);
            return;
          }
        }
        sw.applyFrom(ctx);
        return next();
      });
    },
  };
}
