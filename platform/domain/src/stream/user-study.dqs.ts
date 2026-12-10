import type { ReadonlyAr, Timestamp } from 'dmg-core';
import { OwnStudentDqs } from './own-student.dqs';
import type { SchoolDay } from './school-day';
import type { StudentAr } from './student/student.ar';
import { StudyCalendar } from './study-calendar';
import type { StudySpan } from './study-calendar.types';
import type {
  UserStudy,
  UserStudyRow,
  UserStudySummary,
} from './user-study.types';

type Student = ReadonlyAr<StudentAr>;

/** Наименьший период учёбы в неделях, с которого сводка отдаёт ритм. */
export const RHYTHM_MIN_WEEKS = 4;

/**
 * DQS сводки «Учёба» человека (DOM-07): строки участий (запись и поток) и итоги по его
 * записям. Участие — запись-участник (`isMember`): заявка и отклонённая не
 * входят по построению. Моменты и конец участия — вопросы записи; дни и
 * недели — `StudyCalendar`. «Сейчас» — аргумент (DOM-14).
 */
export class UserStudyDqs {
  private readonly members: readonly Student[];

  /** Записи одного человека (выборка вызывающего), статус любой. */
  constructor(records: readonly Student[]) {
    this.members = records.filter((record) => record.isMember());
  }

  /**
   * Сводка на момент `at` по дням школы: строки в порядке
   * `OwnStudentDqs.ordered()`, итоги — только при участиях.
   */
  build(day: SchoolDay, at: Timestamp): UserStudy {
    const rows = new OwnStudentDqs(this.members)
      .ordered()
      .map((record) => this.row(record));
    const summary = this.summary(new StudyCalendar(day), at);
    return summary === undefined
      ? { streams: rows }
      : { streams: rows, summary };
  }

  /** Строка участия: запись и поток. */
  private row(record: Student): UserStudyRow {
    const { uuid, streamId } = record.view();
    return { studentId: uuid, streamId };
  }

  /** Итоги; участий нет — `undefined`. Поля без данных не отдаются. */
  private summary(
    calendar: StudyCalendar,
    at: Timestamp,
  ): UserStudySummary | undefined {
    const since = this.earliest(
      this.members.map((record) => record.view().enrolledAt),
    );
    if (since === undefined) return undefined;
    const summary: UserStudySummary = { since };
    const studied = this.members.map((record) => ({
      record,
      moments: record.studyMoments(),
    }));
    const moments = studied.flatMap((it) => it.moments);
    const lastStudyAt = this.latest(moments);
    if (lastStudyAt === undefined) return summary;
    summary.lastStudyAt = lastStudyAt;
    const activity = calendar.activity(moments);
    summary.studyDays = activity.days;
    const periodWeeks = calendar.periodWeeks(
      studied.flatMap(({ record, moments }) => this.span(record, moments, at)),
    );
    if (periodWeeks >= RHYTHM_MIN_WEEKS) {
      summary.rhythm = {
        periodWeeks,
        activeWeeks: activity.weeks,
        longestStreak: activity.longestStreak,
      };
    }
    return summary;
  }

  /**
   * Отрезок участия для периода: от первого момента учёбы записи до конца
   * участия (у живой — `at`), но не раньше последнего момента — активные
   * недели всегда в периоде. Запись без моментов отрезка не даёт: «пустые»
   * записи не растягивают период.
   */
  private span(
    record: Student,
    moments: readonly Timestamp[],
    at: Timestamp,
  ): StudySpan[] {
    const from = this.earliest(moments);
    const last = this.latest(moments);
    if (from === undefined || last === undefined) return [];
    return [{ from, to: Math.max(record.endedAt() ?? at, last) }];
  }

  /** Самый ранний момент; пусто — `undefined` (без разворота в аргументы: списки длинные). */
  private earliest(moments: readonly Timestamp[]): Timestamp | undefined {
    return moments.reduce<Timestamp | undefined>(
      (min, at) => (min === undefined || at < min ? at : min),
      undefined,
    );
  }

  /** Самый поздний момент; пусто — `undefined`. */
  private latest(moments: readonly Timestamp[]): Timestamp | undefined {
    return moments.reduce<Timestamp | undefined>(
      (max, at) => (max === undefined || at > max ? at : max),
      undefined,
    );
  }
}
