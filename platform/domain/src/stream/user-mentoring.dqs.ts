import type { ReadonlyAr } from 'dmg-core';
import { OwnStudentDqs } from './own-student.dqs';
import type { StreamAr, StreamView } from './stream/stream.ar';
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

  /** Строки потоков свежими по старту сверху; итоги — если есть хоть один поток. */
  build(): UserMentoring {
    if (this.streams.length === 0) return { streams: [] };
    const total = new OutcomeTally();
    const people = new Set<string>();
    const rows = this.ordered().map((stream) => {
      const tally = new OutcomeTally();
      const participants = this.participants(stream.uuid);
      for (const record of participants) {
        const outcome = record.studyOutcome();
        if (outcome === undefined) continue;
        tally.add(outcome);
        total.add(outcome);
        people.add(record.view().userId);
      }
      return this.row(stream, participants.length, tally);
    });
    return {
      streams: rows,
      summary: { people: people.size, outcomes: total.list() },
    };
  }

  private row(
    { uuid, title, status, startDate, completedAt }: StreamView,
    students: number,
    tally: OutcomeTally,
  ): UserMentoringRow {
    return {
      streamId: uuid,
      title,
      status,
      startDate,
      ...(completedAt === undefined ? {} : { completedAt }),
      students,
      outcomes: tally.list(),
    };
  }

  /** Виды потоков по `startDate` убыванию, при равенстве — по `uuid` (не зависит от входа). */
  private ordered(): StreamView[] {
    return this.streams
      .map((stream) => stream.view())
      .sort((a, b) => {
        if (a.startDate !== b.startDate) return b.startDate - a.startDate;
        if (a.uuid === b.uuid) return 0;
        return a.uuid < b.uuid ? -1 : 1;
      });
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
