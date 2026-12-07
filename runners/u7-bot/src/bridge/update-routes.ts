import * as v from 'valibot';
import { OPEN_SCHOOL_BOT_ENTRY_POINTS } from '../ui/open-school-bot.const';
import { BRIDGE_PATHS, BRIDGE_UPDATE_SCHEMA } from './bridge.const';
import type { BridgeDialogs, UpdateOwner } from './bridge.types';

/** Команда Telegram: `/имя`, `/имя@бот`, затем необязательный текст аргументов через любой пробельный символ. */
const COMMAND = /^\/([A-Za-z0-9_]+)(?:@\S+)?(?:\s+([\s\S]*))?$/;

/**
 * Команды точек входа (`command` и `menu`): `/start`, `/study` ведут беседе и
 * открывают экран точки. Все, кроме `/start`, — только без аргументов.
 */
const COMMAND_NAMES: ReadonlySet<string> = new Set(
  OPEN_SCHOOL_BOT_ENTRY_POINTS.filter(
    (point) => point.via === 'command' || point.via === 'menu',
  ).map((point) => point.key),
);

/** Команды, зарезервированные беседой (TG-04): сигналы раньше таблицы входов. */
const RESERVED_NAMES: ReadonlySet<string> = new Set([
  'help',
  'cancel',
  'back',
  'link',
]);

/** Начало пути старой сессии живой анкеты: у неё своя справка и отмена. */
const QUESTIONNAIRE_PATH = 'questionnaire/';

/**
 * Правило моста перехода «чей апдейт»: нажатие решает форма данных, команда —
 * таблица входов и зарезервированных имён, текст и вложение — диалог старого
 * механизма, события групп школы — сообщество и студенты; прочее — старому.
 * @see update-routes.test.ts — таблица правил по видам диалога и команд.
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
   * Команда личного чата. Имя — без `@бот`, в нижнем регистре, как у
   * `TelegramSignals` пакета. `/start` с любыми аргументами — беседе (ссылку
   * разбирает она); зарезервированные — беседе, пока анкета не жива; команда
   * точки без аргументов — беседе; прочие — старому.
   */
  private static commandOwner(
    text: string,
    path: string | undefined,
  ): UpdateOwner {
    const [, rawName, args] = COMMAND.exec(text) ?? [];
    const name = rawName?.toLowerCase();
    if (name === undefined) return 'legacy';
    if (name === 'start') return 'openSchool';
    if (RESERVED_NAMES.has(name)) {
      return path?.startsWith(QUESTIONNAIRE_PATH) ? 'legacy' : 'openSchool';
    }
    return COMMAND_NAMES.has(name) && (args ?? '').trim() === ''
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
