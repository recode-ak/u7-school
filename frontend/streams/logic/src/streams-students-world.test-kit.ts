import {
  GetStreamProgressUcDef,
  GetStudentProgressUcDef,
  type Standing,
  StreamErrors,
  type StreamProgressRow,
  type StreamProgressSummary,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ok } from 'dmg-core';
import type { RuntimeKit } from 'dmg-ui/testing/fixtures';
import { refuse, StreamsWorld } from './streams-world.test-kit';

// Мир списка студентов потока: к миру потоков добавлено одно чтение
// `getStreamProgress` — строки и сводка отдаются в порядке, который задал тест
// (порядок «внимания ментора» — дело домена, мир его не пересчитывает), сводка
// считается по строкам. Имена — ответ `getUsersByIds` только по запрошенным
// пользователям и только тем, у кого имя задано. Чтения состава и прогресса
// одного студента отвечают, чтобы их вызов был виден в журнале, а не обрывал
// экран. Имена вымышленные.

/** Студент мира: положение, процент и имя; записи и пользователя мир нумерует сам. */
export type StudentSeed = {
  readonly standing: Standing;
  readonly percent?: number;
  /** Нет — профиля у пользователя нет: `getUsersByIds` его не возвращает. */
  readonly name?: string;
};

/** Положения учащихся (в сводке — `studying`), включая ждущих итога. */
const STUDYING: readonly Standing[] = [
  'critical',
  'awaiting_outcome',
  'lagging',
  'on_track',
];

/** Запись студента мира по номеру (с нуля). */
export const studentRecordOf = (i: number): string =>
  `00000000-0000-4000-8000-0000000f${String(i).padStart(4, '0')}`;

/** Пользователь студента мира по номеру (с нуля). */
export const studentUserOf = (i: number): string =>
  `00000000-0000-4000-8000-00000010${String(i).padStart(4, '0')}`;

/** `count` студентов в одном положении: имена «Студент 1…», проценты 50. */
export const students = (
  count: number,
  standing: Standing = 'on_track',
): readonly StudentSeed[] =>
  Array.from({ length: count }, (_, i) => ({
    standing,
    percent: 50,
    name: `Студент ${i + 1}`,
  }));

/** Сводка по положениям, как её считает домен: `awaitingOutcome` — часть `studying`. */
const summaryOf = (seeds: readonly StudentSeed[]): StreamProgressSummary => {
  const count = (standings: readonly Standing[]) =>
    seeds.filter((seed) => standings.includes(seed.standing)).length;
  return {
    total: seeds.length,
    studying: count(STUDYING),
    left: count(['left']),
    passed: count(['passed']),
    notMastered: count(['not_mastered']),
    unfinished: count(['unfinished']),
    awaitingOutcome: count(['awaiting_outcome']),
  };
};

export class StudentsWorld extends StreamsWorld {
  readonly seeds = new Map<string, readonly StudentSeed[]>();

  /** Студенты потока `streamId` в порядке ответа `getStreamProgress`. */
  withStudents(streamId: string, seeds: readonly StudentSeed[]): this {
    this.seeds.set(streamId, seeds);
    return this;
  }

  /** Сводка по студентам потока мира — как её отдаст домен. */
  summaryFor(streamId: string): StreamProgressSummary {
    return summaryOf(this.seeds.get(streamId) ?? []);
  }

  override kit(): RuntimeKit {
    const kit = super.kit();
    kit.ucs.answer(GetStreamProgressUcDef, (call) => {
      const { streamId } = call.input as { streamId: string };
      if (!this.streams.has(streamId)) {
        return refuse(StreamErrors.NOT_FOUND.make({ streamId }));
      }
      const seeds = this.seeds.get(streamId) ?? [];
      return ok({
        summary: summaryOf(seeds),
        students: seeds.map((seed, i) => this.row(seed, i)),
      });
    });
    kit.ucs.answer(GetUsersByIdsUcDef, (call) => {
      const { userIds } = call.input as { userIds: readonly string[] };
      const named = [...this.seeds.values()].flatMap((seeds) =>
        seeds.flatMap((seed, i) =>
          seed.name !== undefined && userIds.includes(studentUserOf(i))
            ? [
                {
                  uuid: studentUserOf(i),
                  name: seed.name,
                  telegramId: 5_000_000_000 + i,
                  roles: ['STUDENT'],
                  createdAt: 0,
                  updatedAt: 0,
                  version: 1,
                },
              ]
            : [],
        ),
      );
      return ok(named);
    });
    kit.ucs.answer(GetStudentProgressUcDef, () =>
      refuse(StudentErrors.NOT_FOUND.make()),
    );
    return kit;
  }

  private row(seed: StudentSeed, i: number): StreamProgressRow {
    const percent = seed.percent ?? 50;
    return {
      studentId: studentRecordOf(i),
      userId: studentUserOf(i),
      standing: seed.standing,
      progress: { completed: percent, total: 100, percent },
      lag: {
        lagLevel:
          seed.standing === 'critical'
            ? 'critical'
            : seed.standing === 'lagging'
              ? 'lagging'
              : 'on_track',
        hoursSinceLastActivity: 0,
        hasActivity: true,
      },
    };
  }
}
