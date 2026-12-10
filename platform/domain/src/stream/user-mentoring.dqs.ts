import type { ReadonlyAr, Timestamp } from 'dmg-core';
import { OwnStudentDqs } from './own-student.dqs';
import type { StreamAr, StreamView } from './stream/stream.ar';
import { StreamProgressDqs } from './stream-progress.dqs';
import type { StreamProgressSummary } from './stream-progress.types';
import { StreamProgressSummaries } from './stream-progress-summary';
import type { StudentAr } from './student/student.ar';
import type { UserMentoring, UserMentoringRow } from './user-mentoring.types';

type Student = ReadonlyAr<StudentAr>;
type Stream = ReadonlyAr<StreamAr>;

/**
 * DQS сводки «Менторство» человека (DOM-07): потоки, которые он ведёт, с
 * с разбивкой студентов (счёт — `StreamProgressDqs`) и итоги по всем потокам.
 * Различный человек считается по самой новой записи-участнику
 * (`OwnStudentDqs.inStream` среди `isMember`): повтор потока не удваивает
 * его, поздняя заявка не стирает участие. Идентичности студентов наружу не
 * отдаются. Только читает.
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
    const people = new Set<string>();
    const breakdowns: StreamProgressSummary[] = [];
    const rows = this.ordered().map((stream) => {
      const view = stream.view();
      for (const record of this.participants(view.uuid)) {
        people.add(record.view().userId);
      }
      const breakdown = this.breakdown(stream, at);
      breakdowns.push(breakdown);
      return this.row(view, breakdown);
    });
    return {
      streams: rows,
      summary: {
        people: people.size,
        breakdown: StreamProgressSummaries.sum(breakdowns),
      },
    };
  }

  private row(
    { uuid, title, status, startDate, completedAt }: StreamView,
    breakdown: StreamProgressSummary,
  ): UserMentoringRow {
    return {
      streamId: uuid,
      title,
      status,
      startDate,
      ...(completedAt === undefined ? {} : { completedAt }),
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
