import type { ReadonlyAr, Timestamp } from 'dmg-core';
import { OwnStudentDqs } from './own-student.dqs';
import type { SchoolDay } from './school-day';
import type { StreamAr } from './stream/stream.ar';
import type { StudentAr } from './student/student.ar';
import { StudentProgressDqs } from './student-progress.dqs';
import { StudyCalendar } from './study-calendar';
import type { StudySpan } from './study-calendar.types';
import type {
  UserStudy,
  UserStudyRow,
  UserStudySummary,
} from './user-study.types';

type Student = ReadonlyAr<StudentAr>;
type Stream = ReadonlyAr<StreamAr>;

/** Наименьший период учёбы в неделях, с которого сводка отдаёт ритм. */
export const RHYTHM_MIN_WEEKS = 4;

/**
 * DQS сводки «Учёба» человека (DOM-07): строки участий и итоги по его записям
 * и потокам. Участие — запись-участник (`isMember`): заявка и отклонённая не
 * входят по построению. Исход, конец участия и моменты учёбы — вопросы
 * записи; прогресс и время — `StudentProgressDqs`; дни и недели —
 * `StudyCalendar`. «Сейчас» — аргумент (DOM-14).
 */
export class UserStudyDqs {
  private readonly members: readonly Student[];

  /** Записи одного человека (выборка вызывающего), статус любой. */
  constructor(records: readonly Student[]) {
    this.members = records.filter((record) => record.isMember());
  }

  /** Различные потоки участий — какие потоки загрузить для `build`. */
  streamIds(): string[] {
    return [...new Set(this.members.map((record) => record.view().streamId))];
  }

  /**
   * Сводка на момент `at` по дням школы: строки в порядке
   * `OwnStudentDqs.ordered()`, итоги — только при участиях. Поток не найден
   * среди `streams` — строка без названия, шагов и времени.
   */
  build(streams: readonly Stream[], day: SchoolDay, at: Timestamp): UserStudy {
    const byId = new Map(streams.map((stream) => [stream.uuid, stream]));
    const rows = new OwnStudentDqs(this.members)
      .ordered()
      .flatMap((record) => this.row(record, byId));
    const summary = this.summary(new StudyCalendar(day), at);
    return summary === undefined
      ? { streams: rows }
      : { streams: rows, summary };
  }

  /** Строка участия; не участник (исхода нет) — пусто. */
  private row(
    record: Student,
    streams: ReadonlyMap<string, Stream>,
  ): UserStudyRow[] {
    const outcome = record.studyOutcome();
    if (outcome === undefined) return [];
    const { uuid, streamId, enrolledAt } = record.view();
    const endedAt = record.endedAt();
    const row: UserStudyRow = {
      studentId: uuid,
      streamId,
      enrolledAt,
      ...(endedAt === undefined ? {} : { endedAt }),
      ...outcome,
    };
    const stream = streams.get(streamId);
    if (stream === undefined) return [row];
    const { title, contentSnapshot } = stream.view();
    const progress = new StudentProgressDqs(contentSnapshot, record);
    row.title = title;
    row.steps = progress.computeProgress();
    const studyMs = progress.studyTime();
    if (studyMs !== undefined) row.studyMs = studyMs;
    return [row];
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
