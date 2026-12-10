import type { ReadonlyAr, Timestamp } from 'dmg-core';
import { OwnStudentDqs } from './own-student.dqs';
import type { StreamAr, StreamView } from './stream/stream.ar';
import { StreamProgressDqs } from './stream-progress.dqs';
import type { StreamProgressSummary } from './stream-progress.types';
import { StreamProgressSummaries } from './stream-progress-summary';
import type { StudentAr } from './student/student.ar';
import { MEMBER_STATUSES } from './student/student.state';
import type { AbandonCause, StudyOutcome } from './student/study-outcome.types';
import type {
  OutcomeCount,
  UserMentoring,
  UserMentoringRow,
} from './user-mentoring.types';

type Student = ReadonlyAr<StudentAr>;
type Stream = ReadonlyAr<StreamAr>;

/**
 * Ранг причины ухода в корзинах: без причины, сам, снят ментором, за
 * бездействие. `Record` исчерпывающий: новая причина — ошибка типов.
 */
const CAUSE_RANK: Record<AbandonCause, number> = {
  voluntary: 1,
  by_mentor: 2,
  inactivity: 3,
};
/** Рангов причины, включая «без причины» (0): шаг ранга статуса. */
const CAUSE_RANKS = Object.keys(CAUSE_RANK).length + 1;

/**
 * Счёт участников по исходам «статус + причина». Порядок корзин — статусы
 * участника (`MEMBER_STATUSES`), у ушедших — по `CAUSE_RANK`;
 * нулевых корзин нет по построению.
 */
class OutcomeTally {
  private readonly counts = new Map<string, OutcomeCount>();

  /** Учесть один исход. */
  add(outcome: StudyOutcome): void {
    const key = `${outcome.status}:${outcome.cause ?? ''}`;
    const bucket = this.counts.get(key);
    if (bucket === undefined) this.counts.set(key, { ...outcome, count: 1 });
    else bucket.count += 1;
  }

  /** Корзины в порядке показа (копии). */
  list(): OutcomeCount[] {
    return [...this.counts.values()]
      .map((bucket) => ({ ...bucket }))
      .sort((a, b) => this.rank(a) - this.rank(b));
  }

  private rank({ status, cause }: StudyOutcome): number {
    const causeRank = cause === undefined ? 0 : CAUSE_RANK[cause];
    return MEMBER_STATUSES.indexOf(status) * CAUSE_RANKS + causeRank;
  }
}

/**
 * DQS сводки «Менторство» человека (DOM-07): потоки, которые он ведёт, с
 * числом участников и исходами, и итоги по всем потокам. Участник потока —
 * человек, его запись — самая новая запись-участник (`OwnStudentDqs.inStream`
 * среди `isMember`): повтор потока не удваивает исход, поздняя заявка не
 * стирает участие. Идентичности студентов наружу не отдаются. Только читает.
 */
export class UserMentoringDqs {
  /**
   * `streams` — потоки ментора; `students` — записи этих потоков (статус
   * любой, записи чужих потоков не считаются).
   */
  constructor(
    private readonly streams: readonly Stream[],
    private readonly students: readonly Student[],
  ) {}

  /**
   * Строки потоков свежими по старту сверху; итоги — если есть хоть один поток.
   * `breakdown` строки — `StreamProgressDqs` на момент `at`, итоговый — их сумма.
   */
  build(at: Timestamp): UserMentoring {
    if (this.streams.length === 0) return { streams: [] };
    const total = new OutcomeTally();
    const people = new Set<string>();
    const breakdowns: StreamProgressSummary[] = [];
    const rows = this.ordered().map((stream) => {
      const view = stream.view();
      const tally = new OutcomeTally();
      const participants = this.participants(view.uuid);
      for (const record of participants) {
        const outcome = record.studyOutcome();
        if (outcome === undefined) continue;
        tally.add(outcome);
        total.add(outcome);
        people.add(record.view().userId);
      }
      const breakdown = this.breakdown(stream, at);
      breakdowns.push(breakdown);
      return this.row(view, participants.length, tally, breakdown);
    });
    return {
      streams: rows,
      summary: {
        people: people.size,
        outcomes: total.list(),
        breakdown: StreamProgressSummaries.sum(breakdowns),
      },
    };
  }

  private row(
    { uuid, title, status, startDate, completedAt }: StreamView,
    students: number,
    tally: OutcomeTally,
    breakdown: StreamProgressSummary,
  ): UserMentoringRow {
    return {
      streamId: uuid,
      title,
      status,
      startDate,
      ...(completedAt === undefined ? {} : { completedAt }),
      students,
      outcomes: tally.list(),
      breakdown,
    };
  }

  /** Сводка исходов потока — та же, что в шапке «Студентов» (`getStreamProgress`). */
  private breakdown(stream: Stream, at: Timestamp): StreamProgressSummary {
    const records = this.students.filter((r) => r.belongsToStream(stream.uuid));
    return new StreamProgressDqs(stream, records).build(at).summary;
  }

  /** Потоки по `startDate` убыванию, при равенстве — по `uuid` (не зависит от входа). */
  private ordered(): Stream[] {
    return this.streams
      .map((stream) => ({ stream, view: stream.view() }))
      .sort((a, b) => {
        if (a.view.startDate !== b.view.startDate) {
          return b.view.startDate - a.view.startDate;
        }
        if (a.view.uuid === b.view.uuid) return 0;
        return a.view.uuid < b.view.uuid ? -1 : 1;
      })
      .map(({ stream }) => stream);
  }

  /** Записи участников потока — по одной на человека. */
  private participants(streamId: string): Student[] {
    const byUser = new Map<string, Student[]>();
    for (const record of this.students) {
      if (!record.isMember() || !record.belongsToStream(streamId)) continue;
      const userId = record.view().userId;
      byUser.set(userId, [...(byUser.get(userId) ?? []), record]);
    }
    return [...byUser.values()].flatMap((records) => {
      const newest = new OwnStudentDqs(records).inStream(streamId);
      return newest === undefined ? [] : [newest];
    });
  }
}
