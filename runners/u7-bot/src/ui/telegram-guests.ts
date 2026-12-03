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

const MemberSchema = v.looseObject({
  user: SenderSchema,
  status: v.string(),
  is_member: v.optional(v.boolean()),
});

const MemberUpdateSchema = v.looseObject({
  chat: ChatSchema,
  from: SenderSchema,
  new_chat_member: MemberSchema,
});

const JoinRequestSchema = v.looseObject({
  chat: ChatSchema,
  from: SenderSchema,
});

const UpdateSchema = v.looseObject({
  chat_member: v.optional(MemberUpdateSchema),
  my_chat_member: v.optional(MemberUpdateSchema),
  chat_join_request: v.optional(JoinRequestSchema),
  message: v.optional(SourceSchema),
  callback_query: v.optional(
    v.looseObject({
      from: SenderSchema,
      message: v.optional(v.looseObject({ chat: ChatSchema })),
    }),
  ),
});

/** Статусы «в группе»; `restricted` — только с `is_member`. */
const IN_GROUP = ['member', 'administrator', 'creator'];

type ParsedUpdate = v.InferOutput<typeof UpdateSchema>;
type ParsedSender = v.InferOutput<typeof SenderSchema>;
type ParsedMember = v.InferOutput<typeof MemberSchema>;

/**
 * Регистрация гостя до приёма апдейта: личный чат (`from.id === chat.id`),
 * вступивший (`chat_member`) в группу сообщества или студентов, подавший
 * заявку (`chat_join_request`) в группу студентов и добавивший бота
 * (`my_chat_member`) в группу сообщества; бот-участник не регистрируется.
 * Сырой апдейт разбирается схемой, типам транспорта класс не верит.
 * Не бросает: отказ или сбой — запись без данных человека. Вторая копия
 * правил регистрации (первая — `ensure-registered.ts`): долг моста перехода.
 */
export class TelegramGuests {
  constructor(private readonly spec: TelegramGuestsSpec) {}

  async register(update: unknown): Promise<void> {
    try {
      const sender = this.senderOf(update);
      if (sender !== undefined) await this.ensure(sender);
    } catch (error) {
      this.spec.logger.error('TelegramGuests', 'сбой регистрации гостя', {
        error: error instanceof Error ? error.name : typeof error,
      });
    }
  }

  private senderOf(update: unknown): GuestSender | undefined {
    const parsed = v.safeParse(UpdateSchema, update);
    if (!parsed.success) return undefined;
    return this.privateSender(parsed.output) ?? this.groupSender(parsed.output);
  }

  private privateSender(update: ParsedUpdate): GuestSender | undefined {
    const { message, callback_query: press } = update;
    const from = message?.from ?? press?.from;
    const chat = message?.chat ?? press?.message?.chat;
    if (from === undefined || chat === undefined) return undefined;
    if (chat.type !== 'private' || from.id !== chat.id) return undefined;
    return TelegramGuests.guest(from);
  }

  /**
   * Группы школы: вступивший (`chat_member`) — в обеих, подавший заявку
   * (`chat_join_request`) — в группе студентов, добавивший бота
   * (`my_chat_member`) — в сообществе.
   */
  private groupSender(update: ParsedUpdate): GuestSender | undefined {
    const {
      chat_member: joined,
      my_chat_member: own,
      chat_join_request: request,
    } = update;
    if (request !== undefined && this.inStudentGroup(request.chat.id)) {
      return TelegramGuests.guest(request.from);
    }
    if (joined !== undefined && this.inSchool(joined.chat.id)) {
      if (!TelegramGuests.isIn(joined.new_chat_member)) return undefined;
      return TelegramGuests.guest(joined.new_chat_member.user);
    }
    if (own !== undefined && this.inCommunity(own.chat.id)) {
      if (own.new_chat_member.user.id !== this.spec.bot) return undefined;
      if (!TelegramGuests.isIn(own.new_chat_member)) return undefined;
      return TelegramGuests.guest(own.from);
    }
    return undefined;
  }

  private inCommunity(chat: number): boolean {
    return String(chat) === this.spec.community;
  }

  private inStudentGroup(chat: number): boolean {
    return String(chat) === this.spec.studentGroup;
  }

  /** Группа сообщества или студентов: сравнение точное, `String(id)`. */
  private inSchool(chat: number): boolean {
    return this.inCommunity(chat) || this.inStudentGroup(chat);
  }

  private static isIn(member: ParsedMember): boolean {
    return (
      IN_GROUP.includes(member.status) ||
      (member.status === 'restricted' && member.is_member === true)
    );
  }

  /** Гость из отправителя; бот — никто. */
  private static guest(sender: ParsedSender): GuestSender | undefined {
    if (sender.is_bot === true) return undefined;
    return {
      id: sender.id,
      name: sender.first_name?.trim() || TELEGRAM_GUEST_DEFAULT_NAME,
      ...(sender.username !== undefined ? { username: sender.username } : {}),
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
