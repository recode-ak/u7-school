import type {
  AudienceCounts,
  AudienceData,
  AudienceGroup,
  AudienceRecipient,
} from './moved-audience.types';

/**
 * Адресаты рассылки «бот переехал» (D-DEBT-38) по данным `DB_DIR`: все
 * пользователи с Telegram id, по порядку — студенты (любая запись студента),
 * затем начавшие или заполнившие анкету, затем остальные. Кто заблокировал
 * бота (`directChannel: blocked`), — пропуск и счёт. Только чтение.
 */
export class MovedAudience {
  /** Статусы анкеты, при которых человек — «заполнял анкету». */
  private static readonly ANSWERED = new Set(['in_progress', 'completed']);
  private static readonly ORDER: readonly AudienceGroup[] = [
    'student',
    'questionnaire',
    'other',
  ];

  constructor(private readonly data: AudienceData) {}

  recipients(): readonly AudienceRecipient[] {
    const students = new Set(this.data.students.map((s) => s.userId));
    const respondents = new Set(
      this.data.questionnaires
        .filter((q) => MovedAudience.ANSWERED.has(q.status))
        .map((q) => q.respondentId),
    );
    const seen = new Set<number>();
    const recipients: AudienceRecipient[] = [];
    for (const user of this.reachable()) {
      if (seen.has(user.telegramId)) continue;
      seen.add(user.telegramId);
      const group: AudienceGroup = students.has(user.uuid)
        ? 'student'
        : respondents.has(user.uuid)
          ? 'questionnaire'
          : 'other';
      recipients.push({ chatId: user.telegramId, group });
    }
    return MovedAudience.ORDER.flatMap((group) =>
      recipients.filter((r) => r.group === group),
    );
  }

  /** Сколько пропущено: заблокировали бота. */
  blocked(): number {
    return this.data.users.filter((u) => u.directChannel === 'blocked').length;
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

  private reachable() {
    return this.data.users.filter((u) => u.directChannel !== 'blocked');
  }
}
