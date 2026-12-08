import { beforeEach, describe, expect, it } from 'bun:test';
import { InactivitySweepJobDef } from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { Trace } from 'dmg-core/app';
import { expectOk } from 'dmg-core/testing';
import { ReinstateStudentUc } from '../uc/reinstate-student.uc';
import {
  contentSnapshot,
  DAY,
  done,
  issued,
  makeEnv,
  mentor,
  OTHER_STREAM,
  REQ,
  STEP_1,
  STEP_2,
  STREAM,
  STUDENT,
  streamOf,
  studentState,
  T0,
  USER,
} from '../uc/student-uc.fixture';
import { InactivitySweepJob } from './inactivity-sweep.job';

// Перенос `api/student/inactivity-sweep-job.test.ts`: предупреждение на 5-й
// день и расписание повтора через 2 дня. Пороги и отбор записей — в домене
// (`student.ar.test.ts`, `student.json-repo.test.ts`). Job доменный:
// пользователя и ментора не читает, события — по одному на запись (UoW).
// Ждущему итога (spec Р-14, `docs/stream.md` §4) отметки бездействия не
// выдаются: правило — в Ar и `StudentProgressDqs`, здесь — что Job берёт
// снимок своего потока каждой записи и читает потоки пакетно.

const OTHER = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
let env: ReturnType<typeof makeEnv>;

/** Прогон Job в момент `T0 + days`; события шины — в `env.ctx.published`. */
async function sweepAt(days: number) {
  env.ctx.setNow(T0 + days * DAY);
  const job = new InactivitySweepJob(env.deps, StreamModuleDef);
  return expectOk(await job.handle(Trace.forJob(InactivitySweepJobDef)));
}
const names = () => env.ctx.published.map((e) => e.name);
const stored = (id = STUDENT) => env.students.restoredOrThrow(id).snapshot();

beforeEach(() => {
  env = makeEnv();
});

describe('InactivitySweepJob — пороги', () => {
  it('5 дней без шагов (от enrolledAt): предупреждение студенту, маркер записан', async () => {
    env.seedStudents(studentState('enrolled'));

    await sweepAt(5);

    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.inactivityWarning',
        { studentId: STUDENT, userId: USER, streamId: STREAM, days: 5 },
      ],
    ]);
    expect(stored().notices).toEqual([
      { kind: 'inactivity_warn_student', sentAt: T0 + 5 * DAY },
    ]);
  });
});

describe('InactivitySweepJob — заявка в идущий поток', () => {
  it.each(['requested', 'declined'] as const)(
    'запись %s не обходится: через 30 дней ни событий, ни записи',
    async (status) => {
      env.seedStudents(studentState(status));

      await sweepAt(30);

      expect(env.ctx.published).toEqual([]);
      expect(env.students.saved).toEqual([]);
    },
  );

  it('запись с «активен с» позже последнего шага: бездействие — от «активен с» (без него предупреждение пришло бы на 12-й день)', async () => {
    env.seedStudents(
      studentState('active', {
        steps: [{ stepId: STEP_1, status: 'issued', issuedAt: T0 + DAY }],
        activeSince: T0 + 10 * DAY,
      }),
    );

    await sweepAt(12);
    expect(env.ctx.published).toEqual([]);

    await sweepAt(15);
    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.inactivityWarning',
        { studentId: STUDENT, userId: USER, streamId: STREAM, days: 5 },
      ],
    ]);
  });
});

describe('InactivitySweepJob — повтор «через 2 дня»', () => {
  it('на 5-й — студенту; на 6-й тихо; на 7-й студенту и ментору; на 8-й тихо; на 9-й оба', async () => {
    env.seedStudents(studentState('active'));
    const seen: string[][] = [];
    for (const day of [5, 6, 7, 8, 9]) {
      env.ctx.published.length = 0;
      await sweepAt(day);
      seen.push(names().map((n) => n.split('.').at(-1) ?? n));
    }
    expect(seen).toEqual([
      ['inactivityWarning'],
      [],
      ['inactivityWarning', 'inactivityRemoveCandidate'],
      [],
      ['inactivityWarning', 'inactivityRemoveCandidate'],
    ]);
  });
});

const STEP_3 = '55555555-5555-4555-8555-555555555555';
const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
/** Идущий студент потока `streamId`; `steps` — пройденные в `T0`. */
const walker = (
  n: number,
  stepIds: string[],
  streamId = STREAM,
  extra: Parameters<typeof studentState>[1] = {},
) =>
  studentState('active', {
    uuid: uuid(n),
    userId: uuid(100 + n),
    streamId,
    steps: stepIds.map((stepId) => done(stepId)),
    ...extra,
  });
const noticed = (n: number) =>
  env.students.restoredOrThrow(uuid(n)).snapshot().notices ?? [];
/** Поток `OTHER_STREAM`: тот же снимок плюс третий шаг. */
const longer = () =>
  streamOf('active', {
    uuid: OTHER_STREAM,
    contentSnapshot: [
      {
        ...(contentSnapshot[0] as (typeof contentSnapshot)[number]),
        lessons: [
          {
            lessonId: '22222222-2222-4222-8222-222222222222',
            lessonTitle: 'Урок 1',
            stepIds: [STEP_1, STEP_2, STEP_3],
          },
        ],
      },
    ],
  });

describe('InactivitySweepJob — ждущий итога', () => {
  beforeEach(() => env.seedStreams(streamOf('active')));

  it('в одном обходе: ждущему итога отметок нет, учащемуся с непройденным шагом — как раньше (студенту и ментору)', async () => {
    env.seedStudents(walker(1, [STEP_1, STEP_2]), walker(2, [STEP_1]));

    await sweepAt(7);

    expect(
      env.ctx.published.map((e) => [
        e.name.split('.').at(-1),
        (e.payload as { studentId: string }).studentId,
      ]),
    ).toEqual([
      ['inactivityWarning', uuid(2)],
      ['inactivityRemoveCandidate', uuid(2)],
    ]);
    expect(noticed(1)).toEqual([]);
    expect(
      noticed(2)
        .map((n) => n.kind)
        .sort(),
    ).toEqual(['inactivity_warn_mentor', 'inactivity_warn_student']);
  });

  it('«ждёт итога» — по снимку своего потока: в потоке с лишним шагом те же пройденные шаги не освобождают от отметки', async () => {
    env.seedStreams(longer());
    env.seedStudents(
      walker(1, [STEP_1, STEP_2]),
      walker(2, [STEP_1, STEP_2], OTHER_STREAM),
    );

    await sweepAt(5);

    expect(
      env.ctx.published.map(
        (e) => (e.payload as { studentId: string }).studentId,
      ),
    ).toEqual([uuid(2)]);
    expect(noticed(1)).toEqual([]);
  });

  describe('потоки читаются не на каждого студента', () => {
    /** Сколько потоков запросил Job: `findById` — по одному, `findByIds` — по числу id. */
    const readStreams = () => {
      let read = 0;
      const { findById, findByIds } = env.streams;
      env.streams.findById = (id) => {
        read++;
        return findById(id);
      };
      env.streams.findByIds = (ids) => {
        read += ids.length;
        return findByIds(ids);
      };
      return () => read;
    };

    it('пять студентов одного потока — поток прочитан не более одного раза', async () => {
      env.seedStudents(
        ...[1, 2, 3, 4, 5].map((n) => walker(n, [STEP_1, STEP_2])),
      );
      const reads = readStreams();

      await sweepAt(5);

      expect(reads()).toBeLessThanOrEqual(1);
      expect(names()).toEqual([]);
    });

    it('два потока по три студента — не более двух чтений, у каждого свой снимок', async () => {
      env.seedStreams(longer());
      env.seedStudents(
        ...[1, 2, 3].map((n) => walker(n, [STEP_1, STEP_2])),
        ...[4, 5, 6].map((n) => walker(n, [STEP_1, STEP_2], OTHER_STREAM)),
      );
      const reads = readStreams();

      await sweepAt(5);

      expect(reads()).toBeLessThanOrEqual(2);
      expect(
        env.ctx.published
          .map((e) => (e.payload as { studentId: string }).studentId)
          .sort(),
      ).toEqual([uuid(4), uuid(5), uuid(6)]);
    });
  });
});

describe('InactivitySweepJob — возврат выбывшего: бездействие от возврата', () => {
  const RETURNED_AT = 20;

  it('уход по бездействию (маркеры есть, шаг давно) → возврат: в день возврата и на 4-й день событий нет, на 5-й — inactivityWarning', async () => {
    env.seedStreams(streamOf('active'));
    env.seedStudents(
      studentState('abandoned', {
        abandonDetails: { who: 'mentor', cause: 'inactivity' },
        currentStepId: STEP_2,
        steps: [done(STEP_1, T0, T0 + DAY), issued(STEP_2, T0 + DAY)],
        notices: [
          { kind: 'inactivity_warn_student', sentAt: T0 + 6 * DAY },
          { kind: 'inactivity_warn_mentor', sentAt: T0 + 7 * DAY },
        ],
      }),
    );
    env.ctx.setNow(T0 + RETURNED_AT * DAY);
    expectOk(
      await new ReinstateStudentUc(env.deps, StreamModuleDef).handle(
        { streamId: STREAM, studentId: STUDENT },
        mentor,
        REQ,
      ),
    );
    env.ctx.published.length = 0;

    await sweepAt(RETURNED_AT);
    await sweepAt(RETURNED_AT + 4);
    expect(env.ctx.published).toEqual([]);

    await sweepAt(RETURNED_AT + 5);
    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.inactivityWarning',
        { studentId: STUDENT, userId: USER, streamId: STREAM, days: 5 },
      ],
    ]);
  });
});

describe('InactivitySweepJob — две живые записи одного человека', () => {
  const SECOND = uuid(2);

  it('отсчёт и маркеры у каждой записи свои: на 5-й день предупреждение по первой, на 6-й — по второй (записана на день позже)', async () => {
    env.seedStreams(
      streamOf('active'),
      streamOf('active', { uuid: OTHER_STREAM }),
    );
    env.seedStudents(
      studentState('active'),
      studentState('active', {
        uuid: SECOND,
        streamId: OTHER_STREAM,
        enrolledAt: T0 + DAY,
      }),
    );

    await sweepAt(5);
    const fifth = env.ctx.published.map((e) => [e.name, e.payload]);
    env.ctx.published.length = 0;
    await sweepAt(6);
    const sixth = env.ctx.published.map((e) => [e.name, e.payload]);

    expect(fifth).toEqual([
      [
        'stream.student.inactivityWarning',
        { studentId: STUDENT, userId: USER, streamId: STREAM, days: 5 },
      ],
    ]);
    expect(sixth).toEqual([
      [
        'stream.student.inactivityWarning',
        {
          studentId: SECOND,
          userId: USER,
          streamId: OTHER_STREAM,
          days: 5,
        },
      ],
    ]);
    expect(stored(STUDENT).notices).toEqual([
      { kind: 'inactivity_warn_student', sentAt: T0 + 5 * DAY },
    ]);
    expect(stored(SECOND).notices).toEqual([
      { kind: 'inactivity_warn_student', sentAt: T0 + 6 * DAY },
    ]);
  });
});
