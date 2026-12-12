import type {
  ReachCounts,
  ReachData,
  ReachOperation,
} from './new-bot-reach.types';

/**
 * Кому после переезда на новый бот ставить «написать не сможет» (D-DEBT-39):
 * человек не действовал в новом боте от своего имени с его выкатки, а признак
 * ещё не `blocked`. След — вызов от имени человека (`caller.kind: 'user'`) по
 * его запросу из канала бота: старый бот данных не пишет, любое нажатие в
 * новом — такой вызов. По событию и из скриптов (`cli`, в т. ч. запись самой
 * миграции) — не нажатие.
 */
export class NewBotReach {
  private readonly acted: ReadonlySet<string>;

  constructor(private readonly data: ReachData) {
    this.acted = new Set(
      data.operations
        .filter((op) => op.at >= data.since)
        .map((op) => NewBotReach.person(op))
        .filter((id) => id !== undefined),
    );
  }

  /** UUID людей к отметке, в порядке файла пользователей. */
  unreached(): string[] {
    return this.data.users
      .filter((u) => u.directChannel !== 'blocked' && !this.acted.has(u.uuid))
      .map((u) => u.uuid);
  }

  counts(): ReachCounts {
    const { users } = this.data;
    const blocked = users.filter((u) => u.directChannel === 'blocked').length;
    const marked = this.unreached().length;
    return {
      total: users.length,
      reached: users.length - blocked - marked,
      blocked,
      marked,
    };
  }

  private static person(op: ReachOperation): string | undefined {
    const pressed =
      op.caller.kind === 'user' &&
      op.trace.cause.kind === 'request' &&
      op.trace.channel !== undefined &&
      op.trace.channel.name !== NewBotReach.SCRIPTS;
    return pressed ? op.caller.subjectId : undefined;
  }

  /** Канал скриптов (`scripts/call-uc.ts`, эта миграция). */
  private static readonly SCRIPTS = 'cli';
}
