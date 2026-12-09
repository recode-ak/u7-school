import { describe, expect, it } from 'bun:test';
import { testUuid } from 'dmg-core/testing';
import { StreamAr } from './stream/stream.ar';
import { stored as streamStored } from './stream/stream.fixture';
import { StreamProgressDqs } from './stream-progress.dqs';
import { StudentAr } from './student/student.ar';
import { closedSession, stored } from './student/student.fixture';
import type { StudentState } from './student/student.state';

// Список студентов потока (`docs/stream.md` §8, spec Р-6, Р-13): `build(at)` —
// строки на студента потока с доменной классификацией `standing` и порядком,
// и сводка по тем же строкам. Отставание — `StreamMembersDqs.roster`, прогресс и
// темп — `StudentProgressDqs`: здесь проверяется сборка, а не их расчёты.

const HOUR = 3_600_000;
const MIN = 60_000;
const DAY_HOURS = 24;
const AT = Date.UTC(2026, 7, 1, 12);

const [S1, S2, S3, S4] = [1, 2, 3, 4].map((n) => testUuid(n, '33333333')) as [
  string,
  string,
  string,
  string,
];
const STEPS = [S1, S2, S3, S4];
const OTHER_STREAM = '99999999-9999-4999-8999-999999999999';

// Один проект, один урок, четыре шага: 0/4 … 4/4 дают 0, 25, 50, 75, 100%.
const stream = StreamAr.restore(
  streamStored('active', {
    contentSnapshot: [
      {
        projectId: testUuid(1, '11111111'),
        projectTitle: 'Введение',
        lessons: [
          {
            lessonId: testUuid(1, '22222222'),
            lessonTitle: 'Урок 1',
            stepIds: STEPS,
          },
        ],
      },
    ],
  }),
);

/**
 * Студент потока: первые `done` шагов пройдены, последняя активность —
 * `hoursAgo` часов назад. `done = 0` — шагов нет (часы 0, не отстаёт).
 */
const member = (
  n: number,
  status: StudentState['status'],
  done: number,
  hoursAgo = 1,
  extra: Partial<StudentState> = {},
) =>
  StudentAr.restore(
    stored(status, {
      uuid: testUuid(n),
      userId: testUuid(n, '11111111'),
      steps: STEPS.slice(0, done).map((stepId) => ({
        stepId,
        status: 'completed' as const,
        issuedAt: AT - hoursAgo * HOUR - MIN,
        completedAt: AT - hoursAgo * HOUR,
      })),
      ...extra,
    }),
  );

const rowsOf = (...students: StudentAr[]) =>
  new StreamProgressDqs(stream, students).build(AT).students;
const summaryOf = (...students: StudentAr[]) =>
  new StreamProgressDqs(stream, students).build(AT).summary;
const idsOf = (...students: StudentAr[]) =>
  rowsOf(...students).map((row) => row.studentId);
const id = (n: number) => testUuid(n);

describe('StreamProgressDqs.build: строки — состав строки', () => {
  it('строка на студента потока: запись, пользователь, standing, прогресс и сырое отставание', () => {
    const rows = rowsOf(member(1, 'active', 1, 3));

    expect(rows).toEqual([
      {
        studentId: id(1),
        userId: testUuid(1, '11111111'),
        standing: 'on_track',
        progress: { completed: 1, total: 4, percent: 25 },
        lag: {
          lagLevel: 'on_track',
          hoursSinceLastActivity: 3,
          hasActivity: true,
        },
      },
    ]);
  });

  it('студент другого потока в список не попадает', () => {
    const foreign = member(2, 'active', 1, 1, { streamId: OTHER_STREAM });

    expect(idsOf(member(1, 'active', 1), foreign)).toEqual([id(1)]);
  });
});

describe('StreamProgressDqs.build: строки — темп', () => {
  it('медиана минут на шаг и преобладающая категория — из `StudentProgressDqs`', () => {
    const timed = member(1, 'active', 1, 1, {
      steps: [
        {
          stepId: S1,
          status: 'completed',
          issuedAt: AT - HOUR - 3 * MIN,
          completedAt: AT - HOUR,
        },
      ],
      studySessions: [closedSession(AT - 2 * HOUR, AT, 'self')],
    });

    const [row] = rowsOf(timed);

    expect(row?.medianTimeMinutes).toBe(3);
    expect(row?.dominantCategory).toMatchObject({
      emoji: '⚡',
      name: 'Спринтер',
      count: 1,
    });
  });

  it('шаги вне занятий — времени нет: ни медианы, ни категории', () => {
    const [row] = rowsOf(member(1, 'active', 2, 1));

    expect(row?.medianTimeMinutes).toBeUndefined();
    expect(row?.dominantCategory).toBeUndefined();
  });
});

describe('StreamProgressDqs.build: строки — standing', () => {
  it('уход — left при любом отставании и прогрессе', () => {
    expect(rowsOf(member(1, 'abandoned', 4, 30 * DAY_HOURS))[0]?.standing).toBe(
      'left',
    );
  });

  it('⏳ побеждает 🛑: прошедший программу с 8 сутками тишины — awaiting_outcome, сырой lag остаётся critical', () => {
    const [row] = rowsOf(member(1, 'active', 4, 8 * DAY_HOURS));

    expect(row?.standing).toBe('awaiting_outcome');
    expect(row?.lag.lagLevel).toBe('critical');
  });

  it('итог поставлен — passed, а не awaiting_outcome, хотя все шаги пройдены', () => {
    expect(rowsOf(member(1, 'advanced', 4, 8 * DAY_HOURS))[0]?.standing).toBe(
      'passed',
    );
  });
});

describe('StreamProgressDqs.build: строки — порядок', () => {
  it('critical → awaiting_outcome → lagging → on_track → завершённые', () => {
    const order = idsOf(
      member(1, 'advanced', 4, 1),
      member(2, 'active', 1, 1),
      member(3, 'active', 1, 5 * DAY_HOURS),
      member(4, 'active', 4, 1),
      member(5, 'active', 1, 8 * DAY_HOURS),
    );

    expect(order).toEqual([id(5), id(4), id(3), id(2), id(1)]);
  });

  it('внутри группы — по убыванию процента прогресса', () => {
    const order = idsOf(
      member(1, 'active', 1, 1),
      member(2, 'active', 3, 1),
      member(3, 'active', 2, 1),
    );

    expect(order).toEqual([id(2), id(3), id(1)]);
  });

  it('ничья по проценту — порядок входа', () => {
    const order = idsOf(
      member(5, 'active', 2, 1),
      member(3, 'active', 2, 1),
      member(4, 'active', 3, 1),
    );

    expect(order).toEqual([id(4), id(5), id(3)]);
  });

  it('завершённые — один ранг: по проценту, а не по виду исхода; ничья — порядок входа', () => {
    const order = idsOf(
      member(1, 'abandoned', 1, 1),
      member(2, 'unfinished', 2, 1),
      member(3, 'advanced', 4, 1),
      member(4, 'not_advanced', 2, 1),
    );

    expect(order).toEqual([id(3), id(2), id(4), id(1)]);
  });
});

describe('StreamProgressDqs.build: сводка', () => {
  const all = () => [
    member(1, 'active', 1, 8 * DAY_HOURS),
    member(2, 'active', 4, 1),
    member(3, 'active', 1, 5 * DAY_HOURS),
    member(4, 'active', 1, 1),
    member(5, 'advanced', 4, 1),
    member(10, 'advanced', 4, 1),
    member(6, 'not_advanced', 4, 1),
    member(7, 'unfinished', 2, 1),
    member(8, 'abandoned', 1, 1),
    member(11, 'abandoned', 1, 1),
    member(12, 'abandoned', 1, 1),
  ];

  // Счётчики разные (passed 2, left 3), чтобы подмена одного другим не прошла;
  // студент другого потока в сводку не входит.
  it('счётчики: «ждёт итога» входит в учащихся и считается отдельно; чужой поток не считается', () => {
    const foreign = member(9, 'active', 1, 1, { streamId: OTHER_STREAM });

    expect(summaryOf(...all(), foreign)).toEqual({
      total: 11,
      studying: 4,
      left: 3,
      passed: 2,
      notMastered: 1,
      unfinished: 1,
      awaitingOutcome: 1,
    });
  });
});
