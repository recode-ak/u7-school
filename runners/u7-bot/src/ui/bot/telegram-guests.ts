import {
  RegisterGuestUcDef,
  UserErrors,
  UserModuleDef,
} from '@u7-scl/domain/user/contract';
import { UserCaller } from 'dmg-core';
import { Trace } from 'dmg-core/app';
import * as v from 'valibot';
import { TELEGRAM_GUEST_DEFAULT_NAME } from './open-school-bot.const';
import type { GuestSender, TelegramGuestsSpec } from './telegram-guests.types';

const SenderSchema = v.looseObject({
  id: v.pipe(v.number(), v.integer()),
  is_bot: v.optional(v.boolean()),
  first_name: v.optional(v.string()),
  username: v.optional(v.string()),
});

const ChatSchema = v.looseObject({ id: v.number(), type: v.string() });

const SourceSchema = v.looseObject({
  from: SenderSchema,
  chat: ChatSchema,
});

const UpdateSchema = v.looseObject({
  message: v.optional(SourceSchema),
  callback_query: v.optional(
    v.looseObject({
      from: SenderSchema,
      message: v.optional(v.looseObject({ chat: ChatSchema })),
    }),
  ),
});

/**
 * Регистрация гостя до приёма апдейта: только личный чат (`from.id === chat.id`),
 * не бот. Сырой апдейт разбирается схемой, типам транспорта класс не верит.
 * Не бросает: отказ или сбой — запись без данных человека. Вторая копия
 * правил регистрации (первая — `ensure-registered.ts`): долг моста перехода.
 */
export class TelegramGuests {
  constructor(private readonly spec: TelegramGuestsSpec) {}

  async register(update: unknown): Promise<void> {
    try {
      const sender = TelegramGuests.senderOf(update);
      if (sender !== undefined) await this.ensure(sender);
    } catch (error) {
      this.spec.logger.error('TelegramGuests', 'сбой регистрации гостя', {
        error: error instanceof Error ? error.name : typeof error,
      });
    }
  }

  private static senderOf(update: unknown): GuestSender | undefined {
    const parsed = v.safeParse(UpdateSchema, update);
    if (!parsed.success) return undefined;
    const { message, callback_query: press } = parsed.output;
    const from = message?.from ?? press?.from;
    const chat = message?.chat ?? press?.message?.chat;
    if (from === undefined || chat === undefined) return undefined;
    if (chat.type !== 'private' || from.id !== chat.id) return undefined;
    if (from.is_bot === true) return undefined;
    return {
      id: from.id,
      name: from.first_name?.trim() || TELEGRAM_GUEST_DEFAULT_NAME,
      ...(from.username !== undefined ? { username: from.username } : {}),
    };
  }

  private async ensure(sender: GuestSender): Promise<void> {
    const { api, callers, botAdminUuid, channel, logger } = this.spec;
    const trace = () =>
      Trace.fromRequest({
        requestId: crypto.randomUUID(),
        channel: { name: channel },
      });
    const known = await callers.resolveByTelegramId(sender.id, trace());
    if (known instanceof UserCaller) return;

    const admin = await callers.resolve(botAdminUuid, trace());
    const result = await api.dispatch(
      UserModuleDef,
      RegisterGuestUcDef.command({
        telegramId: sender.id,
        name: sender.name,
        ...(sender.username !== undefined ? { nick: sender.username } : {}),
      }),
      admin,
      trace(),
    );
    if (result.ok) return;
    if (result.error.code === UserErrors.TELEGRAM_ID_TAKEN.code) return;
    logger.error('TelegramGuests', 'регистрация гостя отклонена', {
      code: result.error.code,
    });
  }
}
