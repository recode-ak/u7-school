import { UserCaller } from 'dmg-core';
import { Trace } from 'dmg-core/app';
import type { Message } from 'dmg-ui/chat-ui';
import * as v from 'valibot';
import { OpenSchoolBotUiAppDef } from './open-school-bot.ui-app';
import type {
  GroupNewcomer,
  StudentGroupGuardSpec,
} from './student-group-guard.types';
import { StudentGroupNotices } from './student-group-notices';
import type { KnownPerson } from './telegram-guests.types';

const SenderSchema = v.looseObject({
  id: v.pipe(v.number(), v.integer()),
  is_bot: v.optional(v.boolean()),
  first_name: v.optional(v.string()),
  username: v.optional(v.string()),
});

const ChatSchema = v.looseObject({ id: v.number() });

const MemberSchema = v.looseObject({
  status: v.string(),
  is_member: v.optional(v.boolean()),
});

const UpdateSchema = v.looseObject({
  chat_join_request: v.optional(
    v.looseObject({
      chat: ChatSchema,
      from: SenderSchema,
      user_chat_id: v.number(),
    }),
  ),
  chat_member: v.optional(
    v.looseObject({
      chat: ChatSchema,
      from: SenderSchema,
      old_chat_member: MemberSchema,
      new_chat_member: v.looseObject({
        ...MemberSchema.entries,
        user: SenderSchema,
      }),
    }),
  ),
});

type ParsedUpdate = v.InferOutput<typeof UpdateSchema>;
type ParsedSender = v.InferOutput<typeof SenderSchema>;
type ParsedMember = v.InferOutput<typeof MemberSchema>;
type JoinRequest = NonNullable<ParsedUpdate['chat_join_request']>;
type MemberChange = NonNullable<ParsedUpdate['chat_member']>;

/** Статусы «в группе»; `restricted` — только с `is_member`. */
const IN_GROUP = ['member', 'administrator', 'creator'];

/**
 * «В группе студентов нужен аккаунт»: заявка и прямое вступление человека
 * без аккаунта. Заявку отклоняет и пишет подавшему (или молчит, если тот
 * заблокировал бота); вошедшего убирает и пишет добавившему, иначе — всем
 * организаторам. Остальное пропускает дальше. `admits` — идти ли апдейту к
 * приёму сообщества: `false` значит «обработан здесь». Не бросает: сбой
 * чтения человека — `error` без данных и `false`, заявка остаётся в Telegram.
 * Отказы Bot API пишет пакет, данных человека в логе нет.
 */
export class StudentGroupGuard {
  private readonly notices = new StudentGroupNotices();

  constructor(private readonly spec: StudentGroupGuardSpec) {}

  async admits(update: unknown): Promise<boolean> {
    const parsed = v.safeParse(UpdateSchema, update);
    if (!parsed.success) return true;
    const { chat_join_request: request, chat_member: change } = parsed.output;
    try {
      if (request !== undefined && this.isStudentGroup(request.chat.id)) {
        return await this.onRequest(request);
      }
      if (change !== undefined && this.isStudentGroup(change.chat.id)) {
        return await this.onMemberChange(change);
      }
      return true;
    } catch (error) {
      this.spec.logger.error('StudentGroupGuard', 'сбой чтения человека', {
        error: error instanceof Error ? error.name : typeof error,
      });
      return false;
    }
  }

  private isStudentGroup(chat: number): boolean {
    return String(chat) === this.spec.studentGroup;
  }

  private async onRequest(request: JoinRequest): Promise<boolean> {
    const { messenger, studentGroup } = this.spec;
    const known = await this.read(request.from.id);
    if (known instanceof UserCaller && known.user.isDirectChannelReachable()) {
      return true;
    }
    const declined = await messenger.community.decline(
      studentGroup,
      String(request.from.id),
    );
    if (known === undefined && declined.ok) {
      await messenger.notify(
        String(request.user_chat_id),
        this.notices.requestRefused(),
      );
    }
    return false;
  }

  private async onMemberChange(change: MemberChange): Promise<boolean> {
    const { user } = change.new_chat_member;
    if (user.is_bot === true || change.from.id === this.spec.bot) return true;
    if (
      !StudentGroupGuard.isIn(change.new_chat_member) ||
      StudentGroupGuard.isIn(change.old_chat_member)
    ) {
      return true;
    }
    if ((await this.read(user.id)) !== undefined) return true;

    const newcomer = StudentGroupGuard.newcomerOf(user);
    const removed = await this.spec.messenger.community.exclude(
      this.spec.studentGroup,
      String(user.id),
    );
    await this.tellAboutNewcomer(change.from, newcomer, removed.ok);
    return false;
  }

  /** Добавившему, если он известен и ему можно написать и дошло; иначе — организаторам. */
  private async tellAboutNewcomer(
    adder: ParsedSender,
    newcomer: GroupNewcomer,
    removed: boolean,
  ): Promise<void> {
    const { known, peer } = await this.adderPeer(adder, newcomer);
    if (peer !== undefined) {
      const message = removed
        ? this.notices.removedByAdder(newcomer)
        : this.notices.notRemoved(newcomer);
      if (await this.send(peer, message)) return;
    }
    let message = this.notices.notRemoved(newcomer);
    if (removed) {
      message = known
        ? this.notices.removedAdderUnreachable(newcomer)
        : this.notices.removedUnknownAdder(newcomer);
    }
    let delivered = false;
    for (const organizer of await this.spec.organizers.peers()) {
      delivered = (await this.send(organizer, message)) || delivered;
    }
    if (!delivered) {
      this.spec.logger.error(
        'StudentGroupGuard',
        'некому сообщить об удалении участника без аккаунта',
      );
    }
  }

  /**
   * Добавивший: `known` — это известный человек (не сам вошедший, не бот),
   * `peer` — его чат, если личный канал открыт. Сбой чтения — `error` без
   * данных: вошедший уже убран, сообщить должны организаторы.
   */
  private async adderPeer(
    adder: ParsedSender,
    newcomer: GroupNewcomer,
  ): Promise<{ known: boolean; peer?: string }> {
    if (adder.id === newcomer.id || adder.is_bot === true) {
      return { known: false };
    }
    try {
      const person = await this.read(adder.id);
      if (person === undefined) return { known: false };
      return person.user.isDirectChannelReachable()
        ? { known: true, peer: String(adder.id) }
        : { known: true };
    } catch (error) {
      this.spec.logger.error('StudentGroupGuard', 'сбой чтения добавившего', {
        error: error instanceof Error ? error.name : typeof error,
      });
      return { known: true };
    }
  }

  private async send(peer: string, message: Message): Promise<boolean> {
    return (await this.spec.messenger.notify(peer, message)).ok;
  }

  /** Человек по telegramId: `UserCaller` или `undefined` (аккаунта нет). */
  private async read(telegramId: number): Promise<KnownPerson | undefined> {
    const caller = await this.spec.callers.resolveByTelegramId(
      telegramId,
      Trace.fromRequest({
        requestId: crypto.randomUUID(),
        channel: { name: OpenSchoolBotUiAppDef.channel },
      }),
    );
    return caller instanceof UserCaller ? caller : undefined;
  }

  private static isIn(member: ParsedMember): boolean {
    return (
      IN_GROUP.includes(member.status) ||
      (member.status === 'restricted' && member.is_member === true)
    );
  }

  private static newcomerOf(user: ParsedSender): GroupNewcomer {
    return {
      id: user.id,
      ...(user.first_name !== undefined ? { firstName: user.first_name } : {}),
      ...(user.username !== undefined && user.username !== ''
        ? { username: user.username }
        : {}),
    };
  }
}
