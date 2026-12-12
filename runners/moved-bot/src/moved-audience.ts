import type {
  AudienceCounts,
  AudienceData,
  AudienceGroup,
  AudienceRecipient,
} from './moved-audience.types';

/**
 * Адресаты рассылки «бот переехал» (D-DEBT-38) по данным `DB_DIR`: все
 * пользователи с личным Telegram id, по порядку — студенты (запись студента,
 * кроме отклонённой заявки),
 * затем начавшие или заполнившие анкету, затем остальные. Кто заблокировал
 * бота (`directChannel: blocked`), — пропуск и счёт. Только чтение.
 */
export class MovedAudience {
  /** Статусы анкеты, при которых человек — «заполнял анкету». */
  private static readonly ANSWERED = new Set(['in_progress', 'completed']);
  /** Статусы записи студента, при которых человек — не студент: заявку отклонили. */
  private static readonly NOT_STUDENT = new Set(['declined']);
  private static readonly ORDER: readonly AudienceGroup[] = [
    'student',
    'questionnaire',
    'other',
  ];

  constructor(private readonly data: AudienceData) {}

  recipients(): readonly AudienceRecipient[] {
    const students = new Set(
      this.data.students
        .filter((s) => !MovedAudience.NOT_STUDENT.has(s.status))
        .map((s) => s.userId),
    );
    const respondents = new Set(
      this.data.questionnaires
        .filter((q) => MovedAudience.ANSWERED.has(q.status))
        .map((q) => q.respondentId),
    );
    // Один Telegram id — один адресат; группа — старшая из его записей.
    const groups = new Map<number, AudienceGroup>();
    for (const user of this.valid()) {
      if (user.directChannel === 'blocked') continue;
      const group: AudienceGroup = students.has(user.uuid)
        ? 'student'
        : respondents.has(user.uuid)
          ? 'questionnaire'
          : 'other';
      const known = groups.get(user.telegramId);
      if (
        known === undefined ||
        MovedAudience.rank(group) < MovedAudience.rank(known)
      ) {
        groups.set(user.telegramId, group);
      }
    }
    const recipients = [...groups].map(([chatId, group]) => ({
      chatId,
      group,
    }));
    return MovedAudience.ORDER.flatMap((group) =>
      recipients.filter((r) => r.group === group),
    );
  }

  /** Сколько пропущено: заблокировали бота (по Telegram id). */
  blocked(): number {
    return new Set(
      this.valid()
        .filter((u) => u.directChannel === 'blocked')
        .map((u) => u.telegramId),
    ).size;
  }

  counts(): AudienceCounts {
    const recipients = this.recipients();
    const count = (group: AudienceGroup) =>
      recipients.filter((r) => r.group === group).length;
    return {
      student: count('student'),
      questionnaire: count('questionnaire'),
      other: count('other'),
    };
  }

  /** Пользователи с личным Telegram id: целый положительный (у групп — отрицательный). */
  private valid() {
    return this.data.users.filter(
      (u) => Number.isInteger(u.telegramId) && u.telegramId > 0,
    );
  }

  private static rank(group: AudienceGroup): number {
    return MovedAudience.ORDER.indexOf(group);
  }
}
