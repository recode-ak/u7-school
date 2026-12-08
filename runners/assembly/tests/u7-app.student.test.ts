import { afterAll, beforeAll, describe, expect, spyOn, test } from 'bun:test';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  ApproveEnrollmentRequestUcDef,
  CompleteStepUcDef,
  CompleteStudentUcDef,
  DropStudentUcDef,
  EnrollStudentUcDef,
  GetGroupInviteUcDef,
  GetStreamMembersUcDef,
  MarkAbandonedUcDef,
  ReinstateStudentUcDef,
  SessionSweepJobDef,
  StartSessionUcDef,
  StreamModuleDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { userSubject } from '@u7-scl/domain/user/testing';
import { UserCaller } from 'dmg-core';
import { type OperationRecord, Trace } from 'dmg-core/app';
import { expectOk, TempDir, testTrace } from 'dmg-core/testing';
import * as Shared from '../src';
import { ConsoleLogger } from '../src/console-logger';
import { U7App } from '../src/u7-app';
import type { U7AppEnv } from '../src/u7-app.types';

// Замена legacy-публикаций `student.enrolled/completed/abandoned` в
// `u7-app.test.ts:356-440`: события публикует UoW модуля `stream` при настоящем
// UC (`dispatch`), и они доходят до ER `wish` (fulfillWish) и `peer-review`
// (createStudentCampaign). Каталог — временный, сид — новый формат файлов.

const STREAM = '0b6f2c1e-8a4d-4f3b-9c2e-1d5a7b9e3f10';
const SCHOOL = 'a0000000-0000-4000-8000-000000000001';
const MENTOR = '66666666-6666-4666-8666-666666666666';
const MODULE = '3f2e1d0c-9b8a-4765-8432-10fedcba9876';
const STEP = '33333333-3333-4333-8333-333333333333';
const RESPONDENT = '11111111-1111-4111-8111-111111111111';
const LEARNER = '77777777-7777-4777-8777-777777777777';
const LEARNER_ROW = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const LEAVER = '88888888-8888-4888-8888-888888888888';
const LEAVER_ROW = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const FINISHER = '12121212-1212-4212-8212-121212121212';
const FINISHER_ROW = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const UNFINISHED = '34343434-3434-4434-8434-343434343434';
const UNFINISHED_ROW = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const TIMER = '56565656-5656-4656-8656-565656565656';
const TIMER_ROW = 'ffffffff-ffff-4fff-8fff-ffffffffffff';
const MINUTE = 60_000;
const T0 = Date.UTC(2026, 5, 1, 10);

const snapshot = [
  {
    projectId: '11111111-1111-4111-8111-111111111111',
    projectTitle: 'Введение',
    lessons: [
      {
        lessonId: '22222222-2222-4222-8222-222222222222',
        lessonTitle: 'Урок 1',
        stepIds: [STEP],
      },
    ],
  },
];

const stream = {
  uuid: STREAM,
  schoolId: SCHOOL,
  title: 'Поток JS-1',
  description: 'Основной поток курса JavaScript',
  mentorId: MENTOR,
  moduleId: MODULE,
  startDate: T0,
  status: 'active',
  contentSnapshot: snapshot,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
};

// Зачисление — в поток в наборе (F-4C), в идущий — заявка; остальные сценарии — в потоке в обучении.
const ENROLL_STREAM = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const enrollingStream = {
  ...stream,
  uuid: ENROLL_STREAM,
  title: 'Поток JS-2',
  status: 'enrollment',
};

const studentRow = (uuid: string, userId: string) => ({
  uuid,
  streamId: STREAM,
  userId,
  enrolledAt: T0,
  status: 'active',
  currentStepId: STEP,
  steps: [{ stepId: STEP, status: 'issued', issuedAt: T0 }],
  createdAt: T0,
  updatedAt: T0,
  version: 0,
});

const env = (dbDir: string): U7AppEnv => ({
  mode: 'test',
  dbDir,
  communityGroup: { id: 1, url: 'https://t.me/test-comm' },
  studentGroup: { id: 2, inviteUrl: 'https://t.me/test-stud' },
});

async function oplogRecords(dbDir: string): Promise<OperationRecord[]> {
  const dir = join(dbDir, 'oplog');
  const files = await readdir(dir).catch(() => [] as string[]);
  const lines = await Promise.all(
    files.map(async (f) => (await readFile(join(dir, f), 'utf8')).split('\n')),
  );
  return lines
    .flat()
    .filter((l) => l !== '')
    .map((l) => JSON.parse(l) as OperationRecord);
}

/** Ждёт записи реакции `module/op` в логе операций. */
async function waitReaction(dbDir: string, module: string, op: string) {
  const deadline = Date.now() + 3000;
  while (Date.now() < deadline) {
    const found = (await oplogRecords(dbDir)).filter(
      (r) => r.module === module && r.op === op && r.kind === 'eventReaction',
    );
    if (found.length > 0) return found;
    await new Promise((r) => setTimeout(r, 20));
  }
  return [];
}

describe('U7App: события студента от UoW модуля stream доходят до ER', () => {
  let tmp: TempDir;
  let dir: string;
  let app: U7App;

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-student-');
    dir = tmp.path;
    await mkdir(join(dir, 'streams'), { recursive: true });
    await Bun.write(
      join(dir, 'streams', 'streams.json'),
      JSON.stringify([stream, enrollingStream]),
    );
    await Bun.write(
      join(dir, 'streams', 'students.json'),
      JSON.stringify([
        studentRow(LEARNER_ROW, LEARNER),
        studentRow(LEAVER_ROW, LEAVER),
        studentRow(FINISHER_ROW, FINISHER),
        studentRow(UNFINISHED_ROW, UNFINISHED),
        studentRow(TIMER_ROW, TIMER),
      ]),
    );
    app = new U7App(env(dir), { logger: new ConsoleLogger() });
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('enrollStudent → stream.student.enrolled → ER fulfillWish (wish)', async () => {
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        EnrollStudentUcDef.command({ streamId: ENROLL_STREAM }),
        new UserCaller(
          userSubject({ uuid: RESPONDENT, roles: ['SUBSCRIBER'] }),
        ),
        testTrace(),
      ),
    );

    expect(await waitReaction(dir, 'wish', 'fulfillWish')).not.toHaveLength(0);
    const rows = JSON.parse(
      await readFile(join(dir, 'streams', 'students.json'), 'utf8'),
    ) as Array<{ userId: string; status: string }>;
    expect(rows.find((r) => r.userId === RESPONDENT)?.status).toBe('enrolled');
  });

  test('completeStudent → stream.student.completed → ER createStudentCampaign (peer-review)', async () => {
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        CompleteStudentUcDef.command({
          streamId: STREAM,
          studentId: LEARNER_ROW,
          outcome: 'advanced',
        }),
        new UserCaller(userSubject({ uuid: MENTOR, roles: ['GUEST'] })),
        testTrace(),
      ),
    );

    expect(
      await waitReaction(dir, 'peer-review', 'createStudentCampaign'),
    ).not.toHaveLength(0);
  });

  test('startSession → completeStep последнего шага → programFinished и sessionClosed на шине (по одному разу); повтор шага второго события не даёт', async () => {
    const finished: string[] = [];
    const closed: string[] = [];
    const unsubscribe = [
      app.eventBus.subscribe(
        StudentEvents.programFinished,
        async (envelope) => {
          finished.push(envelope.payload.studentId);
        },
      ),
      app.eventBus.subscribe(StudentEvents.sessionClosed, async (envelope) => {
        closed.push(
          `${envelope.payload.studentId}:${envelope.payload.closedBy}`,
        );
      }),
    ];
    const caller = new UserCaller(
      userSubject({ uuid: FINISHER, roles: ['GUEST'] }),
    );
    const clock = spyOn(Shared, 'now').mockReturnValue(new Date(T0));
    try {
      expectOk(
        await app.apiApp.dispatch(
          StreamModuleDef,
          StartSessionUcDef.command({
            streamId: STREAM,
            studentId: FINISHER_ROW,
          }),
          caller,
          testTrace(),
        ),
      );
      clock.mockReturnValue(new Date(T0 + 10 * MINUTE));
      const finish = () =>
        app.apiApp.dispatch(
          StreamModuleDef,
          CompleteStepUcDef.command({
            streamId: STREAM,
            studentId: FINISHER_ROW,
            stepId: STEP,
          }),
          caller,
          testTrace(),
        );

      expect(expectOk(await finish())).toEqual({
        level: 'stream',
        completed: true,
      });
      // Занятие закрыто концом программы: повтор шага шага не отмечает.
      expect((await finish()).ok).toBe(false);
    } finally {
      clock.mockRestore();
    }
    await new Promise((r) => setTimeout(r, 50));
    for (const off of unsubscribe) off();

    expect(finished).toEqual([FINISHER_ROW]);
    expect(closed).toEqual([`${FINISHER_ROW}:program_end`]);
  });

  test('таймер занятия на подставных часах: за 44 минуты тихо, на 60-й Job sessionSweep закрывает занятие и публикует sessionTimedOut', async () => {
    const timedOut: string[] = [];
    const unsubscribe = app.eventBus.subscribe(
      StudentEvents.sessionTimedOut,
      async (envelope) => {
        timedOut.push(envelope.payload.studentId);
      },
    );
    const clock = spyOn(Shared, 'now').mockReturnValue(new Date(T0));
    const sweep = () =>
      app.apiApp.runJob(
        StreamModuleDef,
        SessionSweepJobDef,
        Trace.forJob(SessionSweepJobDef),
      );
    const rows = async () =>
      JSON.parse(
        await readFile(join(dir, 'streams', 'students.json'), 'utf8'),
      ) as Array<{
        uuid: string;
        studySessions?: Array<Record<string, unknown>>;
      }>;
    try {
      expectOk(
        await app.apiApp.dispatch(
          StreamModuleDef,
          StartSessionUcDef.command({ streamId: STREAM, studentId: TIMER_ROW }),
          new UserCaller(userSubject({ uuid: TIMER, roles: ['GUEST'] })),
          testTrace(),
        ),
      );

      clock.mockReturnValue(new Date(T0 + 44 * MINUTE));
      expectOk(await sweep());
      await new Promise((r) => setTimeout(r, 50));
      expect(timedOut).toEqual([]);

      clock.mockReturnValue(new Date(T0 + 60 * MINUTE));
      expectOk(await sweep());
      await new Promise((r) => setTimeout(r, 50));
    } finally {
      clock.mockRestore();
      unsubscribe();
    }

    expect(timedOut).toEqual([TIMER_ROW]);
    const row = (await rows()).find((r) => r.uuid === TIMER_ROW);
    expect(row?.studySessions).toMatchObject([
      { startedAt: T0, endedAt: T0, closedBy: 'timeout' },
    ]);
  });

  test('completeStudent(unfinished) → stream.student.completed → ER createStudentCampaign (peer-review)', async () => {
    const count = async () =>
      (await oplogRecords(dir)).filter(
        (r) => r.module === 'peer-review' && r.op === 'createStudentCampaign',
      ).length;
    const before = await count();

    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        CompleteStudentUcDef.command({
          streamId: STREAM,
          studentId: UNFINISHED_ROW,
          outcome: 'unfinished',
        }),
        new UserCaller(userSubject({ uuid: MENTOR, roles: ['GUEST'] })),
        testTrace(),
      ),
    );

    const deadline = Date.now() + 3000;
    let after = before;
    while (Date.now() < deadline && after <= before) {
      after = await count();
      await new Promise((r) => setTimeout(r, 20));
    }
    expect(after).toBeGreaterThan(before);
  });

  test('dropStudent → stream.student.abandoned → ER createStudentCampaign (peer-review)', async () => {
    const before = (await oplogRecords(dir)).filter(
      (r) => r.module === 'peer-review' && r.op === 'createStudentCampaign',
    ).length;

    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        DropStudentUcDef.command({ streamId: STREAM, studentId: LEAVER_ROW }),
        new UserCaller(userSubject({ uuid: LEAVER, roles: ['GUEST'] })),
        testTrace(),
      ),
    );

    const deadline = Date.now() + 3000;
    let after = before;
    while (Date.now() < deadline && after <= before) {
      after = (await oplogRecords(dir)).filter(
        (r) => r.module === 'peer-review' && r.op === 'createStudentCampaign',
      ).length;
      await new Promise((r) => setTimeout(r, 20));
    }
    expect(after).toBeGreaterThan(before);
  });
});

// Лимит попыток кодового слова на настоящей сборке: попытка пишется в
// `streams/enrollment-attempts.json` в той же единице работы, что и ответ
// `wrong_key`; повтор запроса с тем же `requestId` отдаёт сохранённый ответ и
// счёт не удваивает (D-56); слова в файле нет.
describe('U7App: неверное кодовое слово пишет попытку в файл попыток', () => {
  const KEYED_STREAM = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  const KEY = 'секретное-слово';
  const WRONG = 'не-то-слово-123';
  const ENROLLEE = '99999999-9999-4999-8999-999999999999';
  let tmp: TempDir;
  let dir: string;
  let app: U7App;

  const enroll = (word: string, requestId?: string) =>
    app.apiApp.dispatch(
      StreamModuleDef,
      EnrollStudentUcDef.command({
        streamId: KEYED_STREAM,
        enrollmentKey: word,
      }),
      new UserCaller(userSubject({ uuid: ENROLLEE, roles: ['SUBSCRIBER'] })),
      testTrace(requestId),
    );

  const attemptRows = async () =>
    JSON.parse(
      await readFile(join(dir, 'streams', 'enrollment-attempts.json'), 'utf8'),
    ) as Array<{ userId: string; streamId: string; failures: number }>;

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-attempts-');
    dir = tmp.path;
    await mkdir(join(dir, 'streams'), { recursive: true });
    await Bun.write(
      join(dir, 'streams', 'streams.json'),
      JSON.stringify([
        { ...enrollingStream, uuid: KEYED_STREAM, enrollmentKey: KEY },
      ]),
    );
    app = new U7App(env(dir), { logger: new ConsoleLogger() });
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('неверное слово — wrong_key с остатком 2; в файле одна запись пары со счётом 1, слова нет', async () => {
    const res = expectOk(await enroll(WRONG));

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect(await attemptRows()).toMatchObject([
      { userId: ENROLLEE, streamId: KEYED_STREAM, failures: 1 },
    ]);
    const text = await readFile(
      join(dir, 'streams', 'enrollment-attempts.json'),
      'utf8',
    );
    expect(text).not.toContain(WRONG);
    expect(text).not.toContain(KEY);
  });

  test('повтор запроса с тем же requestId — сохранённый ответ, счёт не удваивается', async () => {
    const first = expectOk(await enroll(WRONG, 'same-request'));
    const again = expectOk(await enroll(WRONG, 'same-request'));

    expect(first).toEqual({ outcome: 'wrong_key', attemptsLeft: 1 });
    expect(again).toEqual(first);
    const rows = await attemptRows();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.failures).toBe(2);
  });

  test('ещё одно неверное слово — блокировка; следующая попытка — STUDENT_TOO_MANY_ATTEMPTS, студента нет', async () => {
    const third = expectOk(await enroll(WRONG));
    expect(third).toMatchObject({ outcome: 'wrong_key', attemptsLeft: 0 });
    expect(typeof (third as { lockedUntil?: number }).lockedUntil).toBe(
      'number',
    );

    const blocked = await enroll(KEY);

    expect(blocked.ok).toBe(false);
    expect(!blocked.ok && blocked.error.code).toBe('STUDENT_TOO_MANY_ATTEMPTS');
  });
});

// Поздний вход на настоящей сборке: заявка в идущий поток желание не
// закрывает, одобрение ментором публикует `requestApproved` — его слушает
// ER `fulfillWish`, и желание по модулю потока реализуется.
describe('U7App: одобрение заявки в идущий поток закрывает желание по модулю', () => {
  const APPLICANT = '45454545-4545-4545-8545-454545454545';
  const WISH = '67676767-6767-4767-8767-676767676767';
  let tmp: TempDir;
  let dir: string;
  let app: U7App;

  const wishStatus = async () => {
    const rows = JSON.parse(
      await readFile(join(dir, 'wish', 'wishes.json'), 'utf8'),
    ) as Array<{ uuid: string; status: string }>;
    return rows.find((r) => r.uuid === WISH)?.status;
  };

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-request-');
    dir = tmp.path;
    await mkdir(join(dir, 'streams'), { recursive: true });
    await Bun.write(
      join(dir, 'streams', 'streams.json'),
      JSON.stringify([stream]),
    );
    await mkdir(join(dir, 'wish'), { recursive: true });
    await Bun.write(
      join(dir, 'wish', 'wishes.json'),
      JSON.stringify([
        {
          uuid: WISH,
          userId: APPLICANT,
          target: { kind: 'module', moduleId: MODULE },
          status: 'expressed',
          createdAt: T0,
        },
      ]),
    );
    app = new U7App(env(dir), { logger: new ConsoleLogger() });
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('enrollStudent в идущий поток → заявка; approveEnrollmentRequest ментора → requestApproved → ER fulfillWish: желание fulfilled', async () => {
    const requested = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        EnrollStudentUcDef.command({ streamId: STREAM }),
        new UserCaller(userSubject({ uuid: APPLICANT, roles: ['SUBSCRIBER'] })),
        testTrace(),
      ),
    );
    expect(requested.outcome).toBe('requested');
    const studentId =
      requested.outcome === 'requested' ? requested.studentId : '';

    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        ApproveEnrollmentRequestUcDef.command({ streamId: STREAM, studentId }),
        new UserCaller(userSubject({ uuid: MENTOR, roles: ['GUEST'] })),
        testTrace(),
      ),
    );

    expect(await waitReaction(dir, 'wish', 'fulfillWish')).not.toHaveLength(0);
    expect(await wishStatus()).toBe('fulfilled');
    const rows = JSON.parse(
      await readFile(join(dir, 'streams', 'students.json'), 'utf8'),
    ) as Array<{ uuid: string; status: string }>;
    expect(rows.find((r) => r.uuid === studentId)?.status).toBe('active');
  });
});

// Возврат выбывшего на настоящей сборке: `markAbandoned` → `reinstateStudent`
// (ментор потока) → запись снова `active`, у группы снова основание `studying`,
// состав потока показывает `active`. Основание видно через `getGroupInvite`
// самого вернувшегося: гость без ролей и решения организатора — ссылка
// приходит только по основанию `studying`.
describe('U7App: возврат выбывшего в идущий поток', () => {
  const RETURNEE = '99999999-9999-4999-8999-999999999991';
  const RETURNEE_ROW = '99999999-9999-4999-8999-999999999992';
  let tmp: TempDir;
  let dir: string;
  let app: U7App;
  const mentorCaller = new UserCaller(
    userSubject({ uuid: MENTOR, roles: ['GUEST'] }),
  );
  const returneeCaller = new UserCaller(
    userSubject({ uuid: RETURNEE, roles: ['GUEST'] }),
  );
  const groupInvite = async () =>
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        GetGroupInviteUcDef.command({}),
        returneeCaller,
        testTrace(),
      ),
    );
  const rowOf = async () =>
    (
      JSON.parse(
        await readFile(join(dir, 'streams', 'students.json'), 'utf8'),
      ) as Array<Record<string, unknown> & { uuid: string }>
    ).find((r) => r.uuid === RETURNEE_ROW);

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-reinstate-');
    dir = tmp.path;
    await mkdir(join(dir, 'streams'), { recursive: true });
    await Bun.write(
      join(dir, 'streams', 'streams.json'),
      JSON.stringify([stream]),
    );
    await Bun.write(
      join(dir, 'streams', 'students.json'),
      JSON.stringify([studentRow(RETURNEE_ROW, RETURNEE)]),
    );
    app = new U7App(env(dir), { logger: new ConsoleLogger() });
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('markAbandoned → reinstateStudent: запись active, основание studying (ссылка в группу), состав потока показывает active', async () => {
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        MarkAbandonedUcDef.command({
          streamId: STREAM,
          studentId: RETURNEE_ROW,
          cause: 'by_mentor',
        }),
        mentorCaller,
        testTrace(),
      ),
    );
    expect((await rowOf())?.status).toBe('abandoned');
    expect(await groupInvite()).toEqual({});

    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        ReinstateStudentUcDef.command({
          streamId: STREAM,
          studentId: RETURNEE_ROW,
        }),
        mentorCaller,
        testTrace(),
      ),
    );

    const row = await rowOf();
    expect(row?.status).toBe('active');
    expect(row?.abandonDetails).toBeUndefined();
    expect(await groupInvite()).toEqual({
      inviteUrl: 'https://t.me/test-stud',
    });

    const members = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        GetStreamMembersUcDef.command({ streamId: STREAM }),
        mentorCaller,
        testTrace(),
      ),
    );
    expect(
      members?.students.find((s) => s.studentId === RETURNEE_ROW)?.status,
    ).toBe('active');

    const records = (await oplogRecords(dir)).filter(
      (r) => r.module === 'stream' && r.kind === 'useCase',
    );
    const trace = (op: string, event: string) => {
      const record = records.find((r) => r.op === op);
      expect(record?.input).toMatchObject({ studentId: RETURNEE_ROW });
      expect(record?.events.map((e) => e.name)).toEqual([event]);
    };
    trace('markAbandoned', 'stream.student.abandoned');
    trace('reinstateStudent', 'stream.student.reinstated');
  });
});

// Вернувшийся студент и кампании отзывов на настоящей сборке (Ф4, О-1):
// уход открывает «ушёл», возврат закрывает её окно в момент возврата, завершение
// создаёт вторую кампанию пары «завершил» — адресаты соученики. Время — подставные часы.
describe('U7App: кампании отзывов вернувшегося студента', () => {
  const RETURNEE = '99999999-9999-4999-8999-999999999993';
  const RETURNEE_ROW = '99999999-9999-4999-8999-999999999994';
  const CLASSMATE = '99999999-9999-4999-8999-999999999995';
  const CLASSMATE_ROW = '99999999-9999-4999-8999-999999999996';
  const DAY = 24 * 60 * 60 * 1000;
  let tmp: TempDir;
  let dir: string;
  let app: U7App;
  const mentorCaller = new UserCaller(
    userSubject({ uuid: MENTOR, roles: ['GUEST'] }),
  );

  type CampaignRow = {
    uuid: string;
    subjectId: string;
    createdAt: number;
    expiresAt: number;
    participants: string[];
    payload: { subjectOutcome: string };
  };
  const campaignRows = async (): Promise<CampaignRow[]> => {
    const file = Bun.file(join(dir, 'peer-review', 'campaigns.json'));
    if (!(await file.exists())) return [];
    return ((await file.json()) as CampaignRow[]).filter(
      (c) => c.subjectId === RETURNEE,
    );
  };
  /** Ждёт, пока предикат по кампаниям вернувшегося станет истинным. */
  const waitCampaigns = async (done: (rows: CampaignRow[]) => boolean) => {
    const deadline = Date.now() + 3000;
    let rows = await campaignRows();
    while (!done(rows) && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 20));
      rows = await campaignRows();
    }
    return rows;
  };

  beforeAll(async () => {
    tmp = TempDir.create('u7-app-returnee-campaigns-');
    dir = tmp.path;
    await mkdir(join(dir, 'streams'), { recursive: true });
    await Bun.write(
      join(dir, 'streams', 'streams.json'),
      JSON.stringify([stream]),
    );
    await Bun.write(
      join(dir, 'streams', 'students.json'),
      JSON.stringify([
        studentRow(RETURNEE_ROW, RETURNEE),
        studentRow(CLASSMATE_ROW, CLASSMATE),
      ]),
    );
    app = new U7App(env(dir), { logger: new ConsoleLogger() });
  });

  afterAll(async () => {
    tmp.dispose();
  });

  test('markAbandoned → reinstateStudent → completeStudent: «ушёл» закрыта в момент возврата, затем «завершил» с соучениками', async () => {
    const clock = spyOn(Shared, 'now').mockReturnValue(new Date(T0));
    try {
      expectOk(
        await app.apiApp.dispatch(
          StreamModuleDef,
          MarkAbandonedUcDef.command({
            streamId: STREAM,
            studentId: RETURNEE_ROW,
            cause: 'by_mentor',
          }),
          mentorCaller,
          testTrace(),
        ),
      );
      const afterLeave = await waitCampaigns((rows) => rows.length === 1);
      expect(afterLeave).toHaveLength(1);
      const left = afterLeave[0];
      expect(left?.payload.subjectOutcome).toMatch(/^(dropped|never_started)$/);
      expect(left?.expiresAt).toBe(T0 + 7 * DAY);

      const returnAt = T0 + DAY;
      clock.mockReturnValue(new Date(returnAt));
      expectOk(
        await app.apiApp.dispatch(
          StreamModuleDef,
          ReinstateStudentUcDef.command({
            streamId: STREAM,
            studentId: RETURNEE_ROW,
          }),
          mentorCaller,
          testTrace(),
        ),
      );
      expect(
        await waitReaction(dir, 'peer-review', 'closeLeftCampaign'),
      ).not.toHaveLength(0);
      const afterReturn = await waitCampaigns(
        (rows) => rows[0]?.expiresAt === returnAt,
      );
      expect(afterReturn).toHaveLength(1);
      expect(afterReturn[0]).toMatchObject({
        uuid: left?.uuid,
        createdAt: T0,
        expiresAt: returnAt,
      });

      clock.mockReturnValue(new Date(T0 + 2 * DAY));
      expectOk(
        await app.apiApp.dispatch(
          StreamModuleDef,
          CompleteStudentUcDef.command({
            streamId: STREAM,
            studentId: RETURNEE_ROW,
            outcome: 'advanced',
          }),
          mentorCaller,
          testTrace(),
        ),
      );
      const rows = await waitCampaigns((r) => r.length === 2);
      expect(rows).toHaveLength(2);
      const done = rows.find((r) => r.uuid !== left?.uuid);
      expect(done?.payload.subjectOutcome).toBe('completed_passed');
      expect(done?.participants).toEqual([CLASSMATE]);
      expect(done?.expiresAt).toBe(T0 + 2 * DAY + 7 * DAY);
      // «Ушёл» не перезаписана завершением.
      expect(rows.find((r) => r.uuid === left?.uuid)?.expiresAt).toBe(returnAt);
    } finally {
      clock.mockRestore();
    }
  });
});
