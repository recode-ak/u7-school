import { LINK_CODE } from 'dmg-ui/chat-ui';
import * as v from 'valibot';
import { OPEN_SCHOOL_BOT_ENTRY_POINTS } from '../ui/open-school-bot.const';
import { BRIDGE_PATHS, BRIDGE_UPDATE_SCHEMA } from './bridge.const';
import type { BridgeDialogs, UpdateOwner } from './bridge.types';

/** Команда Telegram: `/имя`, `/имя@бот`, затем необязательный текст аргументов. */
const COMMAND = /^\/([A-Za-z0-9_]+)(?:@\S+)?(?: +(.*))?$/s;

/** Ключи точек входа приложения по ссылке: `/start <ключ>` ведёт беседу на вход точки. */
const LINK_KEYS: ReadonlySet<string> = new Set(
  OPEN_SCHOOL_BOT_ENTRY_POINTS.filter((point) => point.via === 'link').map(
    (point) => point.key,
  ),
);

/**
 * Команды точек входа: `/study` без параметров ведёт беседе и открывает экран
 * точки. `/start` — исключение: без параметра его держит старый механизм.
 */
const COMMAND_NAMES: ReadonlySet<string> = new Set(
  OPEN_SCHOOL_BOT_ENTRY_POINTS.filter(
    (point) => point.via === 'command' && point.key !== 'start',
  ).map((point) => point.key),
);

/**
 * Правило моста перехода «чей апдейт»: нажатие решает форма данных (коды
 * старого механизма всегда с двоеточием, ссылки беседы — без), команда
 * идёт старому (кроме `/start` со ссылкой — беседе, и `/link`, `/cancel` при
 * живом экране беседы), текст и вложение личного чата — владельцу живого экрана
 * по старой сессии отправителя. Участники групп школы — сообщества и
 * студентов (вступил, вышел, статус бота, заявка) — беседе `dmg-ui`. Всё
 * прочее — старому.
 */
export class UpdateRoutes {
  constructor(
    private readonly dialogs: BridgeDialogs,
    private readonly community: string,
    private readonly studentChat: string,
  ) {}

  owner(update: unknown): UpdateOwner {
    const parsed = UpdateRoutes.parse(update);
    if (parsed === undefined) return 'legacy';
    if (this.inSchool(UpdateRoutes.memberChat(parsed))) return 'openSchool';
    const press = parsed.callback_query;
    if (press !== undefined) {
      const legacy = typeof press.data === 'string' && press.data.includes(':');
      return legacy ? 'legacy' : 'openSchool';
    }
    const message = parsed.message;
    if (message?.from === undefined || message.chat.type !== 'private') {
      return 'legacy';
    }
    const dialog = this.dialogs.dialogOf(message.from.id);
    if (typeof message.text === 'string' && message.text.startsWith('/')) {
      return UpdateRoutes.commandOwner(message.text, dialog?.path);
    }
    if (dialog?.input !== undefined) return 'legacy';
    return UpdateRoutes.onBridge(dialog?.path) ? 'openSchool' : 'legacy';
  }

  /** Путь старой сессии — якорь моста: живой экран человека у беседы. */
  static onBridge(path: string | undefined): boolean {
    return path !== undefined && BRIDGE_PATHS.includes(path);
  }

  /**
   * Команда: `/start <параметр>` с кодом ссылки или ключом точки `link` —
   * беседе, `/link` и `/cancel` — беседе при живом экране беседы, команда
   * точки входа без параметров (`/study`) — беседе всегда; прочие — старому.
   * Параметр — недоверенный текст: сверяется целиком.
   */
  private static commandOwner(
    text: string,
    path: string | undefined,
  ): UpdateOwner {
    const [, name, args] = COMMAND.exec(text) ?? [];
    if (name === 'link' || name === 'cancel') {
      return UpdateRoutes.onBridge(path) ? 'openSchool' : 'legacy';
    }
    if (
      name !== undefined &&
      COMMAND_NAMES.has(name) &&
      (args ?? '').trim() === ''
    ) {
      return 'openSchool';
    }
    // `/start <один параметр>`: больше слов — не ссылка.
    const param = name === 'start' ? args?.trim() : undefined;
    if (param === undefined || param === '' || /\s/.test(param)) {
      return 'legacy';
    }
    return LINK_CODE.test(param) || LINK_KEYS.has(param)
      ? 'openSchool'
      : 'legacy';
  }

  /**
   * Ключ общей очереди: чат сообщения или нажатия, у нажатия без сообщения —
   * отправитель; у апдейта участников группы школы — `chat.id` своей группы
   * (очереди групп сообщества и студентов независимы).
   */
  static chat(
    update: unknown,
    community: string,
    studentChat: string,
  ): number | undefined {
    const parsed = UpdateRoutes.parse(update);
    if (parsed === undefined) return undefined;
    const member = UpdateRoutes.memberChat(parsed);
    if (member === undefined) {
      const press = parsed.callback_query;
      return (
        parsed.message?.chat.id ?? press?.message?.chat.id ?? press?.from.id
      );
    }
    return UpdateRoutes.inGroup(member, community, studentChat)
      ? member
      : undefined;
  }

  /** Группа школы — сообщества или студентов: сравнение точное, `String(id)`. */
  private inSchool(member: number | undefined): boolean {
    return UpdateRoutes.inGroup(member, this.community, this.studentChat);
  }

  private static inGroup(
    member: number | undefined,
    community: string,
    studentChat: string,
  ): boolean {
    if (member === undefined) return false;
    const handle = String(member);
    return handle === community || handle === studentChat;
  }

  /** `chat.id` апдейта участников группы; других видов — `undefined`. */
  private static memberChat(
    parsed: v.InferOutput<typeof BRIDGE_UPDATE_SCHEMA>,
  ): number | undefined {
    return (
      parsed.chat_member?.chat.id ??
      parsed.my_chat_member?.chat.id ??
      parsed.chat_join_request?.chat.id
    );
  }

  /** Ключ передач: отправитель апдейта. */
  static person(update: unknown): number | undefined {
    const parsed = UpdateRoutes.parse(update);
    return parsed?.message?.from?.id ?? parsed?.callback_query?.from.id;
  }

  /** Апдейт личного чата: только такие идут через подмену dev и передачи. */
  static isPrivate(update: unknown): boolean {
    const parsed = UpdateRoutes.parse(update);
    const chat = parsed?.message?.chat ?? parsed?.callback_query?.message?.chat;
    return chat?.type === 'private';
  }

  static updateId(update: unknown): number | undefined {
    return UpdateRoutes.parse(update)?.update_id;
  }

  private static parse(
    update: unknown,
  ): v.InferOutput<typeof BRIDGE_UPDATE_SCHEMA> | undefined {
    const parsed = v.safeParse(BRIDGE_UPDATE_SCHEMA, update);
    return parsed.success ? parsed.output : undefined;
  }
}
