import type { ReadonlyAr, Timestamp } from 'dmg-core';
import type {
  AlumniCandidate,
  AlumniDue,
  AlumniReviewTerm,
} from './alumni-review.types';
import { GroupBasesDqs } from './group-bases.dqs';
import type { StudentAr } from './student/student.ar';
import type { GroupBasis } from './student-group.types';

/** Основания, которые держит только выпуск: лишь они дают срок пересмотра. */
const ALUMNI_BASES: readonly GroupBasis[] = ['graduate', 'wants_to_continue'];

/**
 * DQS «пора ли пересмотреть выпускников» (Ф7, В3, В4): по кандидатам с их
 * записями и фактами решает, кому пора на пересмотр и о ком спросить в этом
 * прогоне. Спрашиваются все, чьё основание держится только выпуском (с любым
 * выбором «что дальше»): у принятого организатором, с ролью школы или с живой
 * записью основание есть и без выпуска, «Убрать» им ничего бы не дало.
 * Только читает (DOM-14): ни часов, ни репозиториев — «сейчас» приходит
 * аргументом.
 *
 * @see alumni-review.dqs.test.ts — ветки отбора и срока
 */
export class AlumniReviewDqs {
  constructor(
    private readonly candidates: readonly AlumniCandidate[],
    private readonly term: AlumniReviewTerm,
  ) {}

  /** Кому пора: срок вышел (`dueAt <= at`). Порядок — давние первыми. */
  due(at: Timestamp): AlumniDue[] {
    const due: AlumniDue[] = [];
    for (const candidate of this.candidates) {
      const one = this.termOf(candidate);
      if (one !== undefined && one.dueAt <= at) due.push(one);
    }
    return due.sort(
      (a, b) =>
        a.dueAt - b.dueAt ||
        (a.userId < b.userId ? -1 : Number(a.userId > b.userId)),
    );
  }

  /**
   * О ком спросить в этом прогоне: ни разу не спрашивали — все, кому пора;
   * иначе — те, чей срок наступил после прошлого вопроса (стал нуждаться), и
   * не ответившие, когда от прошлого вопроса прошёл срок (school.md §3).
   * Список на экране — всегда `due(at)`: не ответившие остаются в нём.
   */
  toAsk(at: Timestamp, lastRequestedAt: Timestamp | undefined): AlumniDue[] {
    const due = this.due(at);
    if (lastRequestedAt === undefined) return due;
    const againAt = this.term.day.startOfDayAfterMonths(
      lastRequestedAt,
      this.term.months,
    );
    return due.filter((one) => one.dueAt > lastRequestedAt || againAt <= at);
  }

  /** Человек на пересмотре: срок истекает от последнего выпуска или «оставить». */
  private termOf(candidate: AlumniCandidate): AlumniDue | undefined {
    const bases = new GroupBasesDqs(candidate.records, candidate.facts).bases();
    if (bases.length === 0) return undefined;
    if (!bases.every((basis) => ALUMNI_BASES.includes(basis))) return undefined;
    let lastStudiedAt: Timestamp | undefined;
    let latest: ReadonlyAr<StudentAr> | undefined;
    let anchor: Timestamp | undefined;
    for (const record of candidate.records) {
      const graduated = record.graduatedAt();
      const reviewed = record.reviewAnchor();
      if (graduated === undefined || reviewed === undefined) continue;
      if (lastStudiedAt === undefined || graduated > lastStudiedAt) {
        lastStudiedAt = graduated;
        latest = record;
      }
      if (anchor === undefined || reviewed > anchor) anchor = reviewed;
    }
    if (
      latest === undefined ||
      lastStudiedAt === undefined ||
      anchor === undefined
    ) {
      return undefined;
    }
    return {
      userId: candidate.userId,
      record: latest,
      lastStudiedAt,
      dueAt: this.term.day.startOfDayAfterMonths(anchor, this.term.months),
    };
  }
}
