import { describe, expect, it } from 'bun:test';
import { testUuid } from 'dmg-core/testing';
import { StreamAr } from './stream/stream.ar';
import { stored as streamStored } from './stream/stream.fixture';
import { StreamMembersDqs } from './stream-members.dqs';
import { StudentAr } from './student/student.ar';
import { openSession, stored } from './student/student.fixture';
import type { StudentState } from './student/student.state';

// `facts` — вход правила `studentsSettled` (бывш. порт `StreamStudents.factsOf`,
// legacy-stream-students.test.ts); `roster` — `categorizeStudents` (stream-ds.test.ts):
// отставание считается по всем студентам, медиана — только по учащимся.

const HOUR = 3_600_000;
const AT = Date.UTC(2026, 7, 1, 12);
const STEP = '33333333-3333-4333-8333-333333333333';

const hoursAgo = (hours: number) => AT - hours * HOUR;
const withActivity = (
  uuid: string,
  status: StudentState['status'],
  lastHoursAgo?: number,
) =>
  StudentAr.restore(
    stored(status, {
      uuid,
      userId: `11111111-1111-4111-8111-11111111111${uuid.at(-1)}`,
      steps:
        lastHoursAgo === undefined
          ? []
          : [
              {
                stepId: STEP,
                status: 'completed',
                issuedAt: hoursAgo(lastHoursAgo + 1),
                completedAt: hoursAgo(lastHoursAgo),
              },
            ],
    }),
  );

const stream = StreamAr.restore(streamStored('active'));

describe('StreamMembersDqs.facts', () => {
  it('факт по каждому студенту: статус, settled, inProgress, neverStarted', () => {
    const facts = new StreamMembersDqs(stream, [
      withActivity(testUuid(1), 'enrolled'),
      withActivity(testUuid(2), 'active', 2),
      withActivity(testUuid(3), 'abandoned'),
      withActivity(testUuid(4), 'advanced', 2),
      withActivity(testUuid(5), 'not_advanced', 2),
      withActivity(testUuid(6), 'unfinished', 2),
    ]).facts();
    expect(
      facts.map((f) => [
        f.studentId,
        f.status,
        f.settled,
        f.inProgress,
        f.neverStarted,
      ]),
    ).toEqual([
      [testUuid(1), 'enrolled', false, true, false],
      [testUuid(2), 'active', false, true, false],
      [testUuid(3), 'abandoned', true, false, true],
      [testUuid(4), 'advanced', true, false, false],
      [testUuid(5), 'not_advanced', true, false, false],
      [testUuid(6), 'unfinished', true, false, false],
    ]);
    expect(facts[0]?.userId).toBe(`11111111-1111-4111-8111-111111111111`);
  });
});

describe('StreamMembersDqs — заявки в потоке', () => {
  const students = () => [
    withActivity(testUuid(1), 'active', 2),
    withActivity(testUuid(2), 'requested'),
    withActivity(testUuid(3), 'declined'),
    withActivity(testUuid(4), 'abandoned'),
  ];

  it('facts — все записи потока: заявка не settled (блокирует завершение), отклонённая settled', () => {
    const facts = new StreamMembersDqs(stream, students()).facts();
    expect(
      facts.map((f) => [f.studentId, f.status, f.settled, f.inProgress]),
    ).toEqual([
      [testUuid(1), 'active', false, true],
      [testUuid(2), 'requested', false, false],
      [testUuid(3), 'declined', true, false],
      [testUuid(4), 'abandoned', true, false],
    ]);
  });

  it('memberFacts — только участники: заявки и отклонённой нет, статус и факты прежние', () => {
    const facts = new StreamMembersDqs(stream, students()).memberFacts();
    expect(
      facts.map((f) => [f.studentId, f.status, f.settled, f.inProgress]),
    ).toEqual([
      [testUuid(1), 'active', false, true],
      [testUuid(4), 'abandoned', true, false],
    ]);
  });

  it('roster — только участники: заявка и отклонённая в составе не видны', () => {
    const res = new StreamMembersDqs(stream, students()).roster(AT);
    expect(res.map((r) => r.studentId)).toEqual([testUuid(1), testUuid(4)]);
  });
});

describe('StreamMembersDqs.requests', () => {
  const at = (
    uuid: string,
    status: StudentState['status'],
    enrolledAt: number,
  ) => StudentAr.restore(stored(status, { uuid, enrolledAt }));
  const ids = (...students: StudentAr[]) =>
    new StreamMembersDqs(stream, students)
      .requests()
      .map((s) => s.snapshot().uuid);

  it('только ждущие заявки: отклонённые, одобренные и участники не входят', () => {
    expect(
      ids(
        at(testUuid(1), 'requested', 10),
        at(testUuid(2), 'declined', 5),
        at(testUuid(3), 'active', 1),
        at(testUuid(4), 'abandoned', 2),
        at(testUuid(5), 'advanced', 3),
      ),
    ).toEqual([testUuid(1)]);
  });

  it('давние первыми, порядок во входе не важен', () => {
    expect(
      ids(
        at(testUuid(1), 'requested', 30),
        at(testUuid(2), 'requested', 10),
        at(testUuid(3), 'requested', 20),
      ),
    ).toEqual([testUuid(2), testUuid(3), testUuid(1)]);
  });

  it('при равном enrolledAt — по uuid', () => {
    expect(
      ids(
        at(testUuid(3), 'requested', 10),
        at(testUuid(1), 'requested', 10),
        at(testUuid(2), 'requested', 10),
      ),
    ).toEqual([testUuid(1), testUuid(2), testUuid(3)]);
  });

  it('заявок нет — пусто', () => {
    expect(ids(at(testUuid(1), 'active', 1))).toEqual([]);
    expect(ids()).toEqual([]);
  });
});

describe('StreamMembersDqs.roster', () => {
  const roster = (...students: StudentAr[]) =>
    new StreamMembersDqs(stream, students).roster(AT);
  const lag = (...students: StudentAr[]) =>
    roster(...students).map((r) => r.lagLevel);

  it('запись на студента, порядок входа, hoursSinceLastActivity', () => {
    const res = roster(
      withActivity(testUuid(1), 'active', 3),
      withActivity(testUuid(2), 'active', 5),
    );
    expect(res.map((r) => r.studentId)).toEqual([testUuid(1), testUuid(2)]);
    expect(res[0]?.hoursSinceLastActivity).toBe(3);
  });

  it('студент без шагов — on_track, 0 часов', () => {
    const res = roster(withActivity(testUuid(1), 'active'));
    expect(res[0]).toMatchObject({
      lagLevel: 'on_track',
      hoursSinceLastActivity: 0,
      hasActivity: false,
    });
    expect(res[0]?.lagReason).toBeUndefined();
  });

  it('есть шаги — hasActivity true', () => {
    expect(roster(withActivity(testUuid(1), 'active', 3))[0]?.hasActivity).toBe(
      true,
    );
  });

  it('lagReason: по часам — pause, по медиане — pace, иначе нет', () => {
    const reasons = (...s: StudentAr[]) => roster(...s).map((r) => r.lagReason);
    expect(reasons(withActivity(testUuid(1), 'active', 4 * 24 + 1))).toEqual([
      'pause',
    ]);
    expect(
      reasons(
        withActivity(testUuid(1), 'active', 1),
        withActivity(testUuid(2), 'active', 50),
      ),
    ).toEqual([undefined, 'pace']);
    expect(reasons(withActivity(testUuid(1), 'active', 7 * 24 + 1))).toEqual([
      undefined,
    ]);
  });

  it('больше 7 суток — critical', () => {
    expect(lag(withActivity(testUuid(1), 'active', 7 * 24 + 1))).toEqual([
      'critical',
    ]);
  });

  it('больше 4 суток — lagging; ровно 4 суток — on_track', () => {
    expect(lag(withActivity(testUuid(1), 'active', 4 * 24 + 1))).toEqual([
      'lagging',
    ]);
    expect(lag(withActivity(testUuid(1), 'active', 4 * 24))).toEqual([
      'on_track',
    ]);
  });

  it('терминальные статусы — всегда on_track', () => {
    expect(
      lag(
        withActivity(testUuid(1), 'abandoned', 30 * 24),
        withActivity(testUuid(2), 'advanced', 30 * 24),
        withActivity(testUuid(3), 'not_advanced', 30 * 24),
      ),
    ).toEqual(['on_track', 'on_track', 'on_track']);
  });

  it('медиана: on_track по времени, но отстаёт на 30%+ → lagging', () => {
    // 1 ч и 50 ч: медиана 25.5, порог 33.15
    expect(
      lag(
        withActivity(testUuid(1), 'active', 1),
        withActivity(testUuid(2), 'active', 50),
      ),
    ).toEqual(['on_track', 'lagging']);
  });

  it('медиана считается только по учащимся: ушедшие с давней активностью её не сдвигают', () => {
    expect(
      lag(
        withActivity(testUuid(1), 'active', 10),
        withActivity(testUuid(2), 'abandoned', 3 * 24),
      ),
    ).toEqual(['on_track', 'on_track']);
  });
});

describe('StreamMembersDqs.roster — «активен с» (возврат выбывшего, одобренная заявка)', () => {
  const withSince = (
    uuid: string,
    lastStepHoursAgo: number | undefined,
    activeSinceHoursAgo: number | undefined,
  ) =>
    StudentAr.restore(
      stored('active', {
        uuid,
        userId: `11111111-1111-4111-8111-11111111111${uuid.at(-1)}`,
        steps:
          lastStepHoursAgo === undefined
            ? []
            : [
                {
                  stepId: STEP,
                  status: 'completed',
                  issuedAt: hoursAgo(lastStepHoursAgo + 1),
                  completedAt: hoursAgo(lastStepHoursAgo),
                },
              ],
        ...(activeSinceHoursAgo === undefined
          ? {}
          : { activeSince: hoursAgo(activeSinceHoursAgo) }),
      }),
    );
  const roster = (...students: StudentAr[]) =>
    new StreamMembersDqs(stream, students).roster(AT);

  it('вернувшийся: шаг 30 суток назад, activeSince 2 часа назад — on_track, 2 часа без активности', () => {
    const [entry] = roster(withSince(testUuid(1), 30 * 24, 2));
    expect(entry).toMatchObject({
      lagLevel: 'on_track',
      hoursSinceLastActivity: 2,
    });
    expect(entry?.lagReason).toBeUndefined();
  });

  it('hasActivity — по шагам и занятиям, activeSince его не даёт', () => {
    const res = roster(
      withSince(testUuid(1), 30 * 24, 2),
      withSince(testUuid(2), undefined, 2),
    );
    expect(res.map((r) => r.hasActivity)).toEqual([true, false]);
  });

  it('без шагов, activeSince 10 часов назад — отсчёт от activeSince', () => {
    const [entry] = roster(withSince(testUuid(1), undefined, 10));
    expect(entry).toMatchObject({
      lagLevel: 'on_track',
      hoursSinceLastActivity: 10,
      hasActivity: false,
    });
  });

  it('activeSince раньше последнего шага — отсчёт от шага (как раньше)', () => {
    const [entry] = roster(withSince(testUuid(1), 3, 100));
    expect(entry?.hoursSinceLastActivity).toBe(3);
  });

  it('без activeSince — как раньше: от шага, давний шаг даёт critical', () => {
    const [entry] = roster(withSince(testUuid(1), 8 * 24, undefined));
    expect(entry).toMatchObject({
      lagLevel: 'critical',
      hoursSinceLastActivity: 8 * 24,
    });
  });

  it('вернувшийся не тянет медиану учащихся вверх: медленный сосед получает pace', () => {
    // 1 ч (от activeSince, не 30 суток от шага) и 50 ч: медиана 25.5, порог 33.15
    const res = roster(
      withSince(testUuid(1), 30 * 24, 1),
      withSince(testUuid(2), 50, undefined),
    );
    expect(res.map((r) => [r.lagLevel, r.lagReason])).toEqual([
      ['on_track', undefined],
      ['lagging', 'pace'],
    ]);
  });
});

describe('StreamMembersDqs.roster — занятие (ФР-17)', () => {
  const withSession = (
    uuid: string,
    stepHoursAgo: number | undefined,
    actionHoursAgo: number,
  ) =>
    StudentAr.restore(
      stored('active', {
        uuid,
        userId: `11111111-1111-4111-8111-11111111111${uuid.at(-1)}`,
        steps:
          stepHoursAgo === undefined
            ? []
            : [
                {
                  stepId: STEP,
                  status: 'completed',
                  issuedAt: hoursAgo(stepHoursAgo + 1),
                  completedAt: hoursAgo(stepHoursAgo),
                },
              ],
        studySessions: [
          openSession(hoursAgo(actionHoursAgo), {
            lastActionAt: hoursAgo(actionHoursAgo),
          }),
        ],
      }),
    );
  const roster = (...students: StudentAr[]) =>
    new StreamMembersDqs(stream, students).roster(AT);

  it('начатое занятие без отметки шага — не отстаёт: активность по lastActionAt', () => {
    // Последний шаг 5 суток назад — отстаёт; занятие начато 2 часа назад
    const [entry] = roster(withSession(testUuid(1), 5 * 24, 2));

    expect(entry).toMatchObject({
      lagLevel: 'on_track',
      hoursSinceLastActivity: 2,
    });
  });

  it('только занятие, шагов нет — часы считаются от занятия, а не 0', () => {
    const [entry] = roster(withSession(testUuid(1), undefined, 3));

    expect(entry?.hoursSinceLastActivity).toBe(3);
  });
});
