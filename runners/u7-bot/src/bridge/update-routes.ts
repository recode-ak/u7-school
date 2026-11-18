import * as v from 'valibot';
import { BRIDGE_UPDATE_SCHEMA, SCHOOL_BRIDGE } from './bridge.const';
import type { BridgeDialogs, UpdateOwner } from './bridge.types';

/**
 * Правило моста перехода «чей апдейт»: нажатие решает форма данных (коды
 * старого механизма всегда с двоеточием, ссылки беседы — без), команда
 * идёт старому, текст и вложение личного чата — владельцу живого экрана
 * по старой сессии отправителя. Всё прочее — старому.
 */
export class UpdateRoutes {
  constructor(private readonly dialogs: BridgeDialogs) {}

  owner(update: unknown): UpdateOwner {
    const parsed = UpdateRoutes.parse(update);
    if (parsed === undefined) return 'legacy';
    const press = parsed.callback_query;
    if (press !== undefined) {
      const legacy = typeof press.data === 'string' && press.data.includes(':');
      return legacy ? 'legacy' : 'openSchool';
    }
    const message = parsed.message;
    if (message?.from === undefined || message.chat.type !== 'private') {
      return 'legacy';
    }
    if (typeof message.text === 'string' && message.text.startsWith('/')) {
      return 'legacy';
    }
    const dialog = this.dialogs.dialogOf(message.from.id);
    if (dialog?.input !== undefined) return 'legacy';
    return dialog?.path === SCHOOL_BRIDGE.path ? 'openSchool' : 'legacy';
  }

  /** Ключ общей очереди: чат сообщения или нажатия, у нажатия без сообщения — отправитель. */
  static chat(update: unknown): number | undefined {
    const parsed = UpdateRoutes.parse(update);
    const press = parsed?.callback_query;
    return (
      parsed?.message?.chat.id ?? press?.message?.chat.id ?? press?.from.id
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
