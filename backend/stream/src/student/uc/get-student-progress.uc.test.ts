import { beforeEach, describe, expect, it } from 'bun:test';
import type { StudentState } from '@u7-scl/domain/stream';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { GetStudentProgressUc } from './get-student-progress.uc';
import {
  closedSession,
  done,
  issued,
  MINUTE,
  makeEnv,
  OTHER_STREAM,
  owner,
  REQ,
  STEP_1,
  STEP_2,
  STUDENT,
  streamOf,
  studentState,
  T0,
} from './student-uc.fixture';

// Перенос `api/student/get-student-progress-uc.test.ts`: прогресс виден любому
// (allowAll); «Студент не найден» — not_found. Расчёты UI (вариант a)
// теперь в ответе: `progress { module, projects, card, tree, step?, lesson? }`.

const LESSON = '22222222-2222-4222-8222-222222222222';
let env: ReturnType<typeof makeEnv>;
const ask = (
  extra: { stepId?: string; lessonId?: string } = {},
  caller: Caller<StreamUser> = owner,
) =>
  new GetStudentProgressUc(env.deps, StreamModuleDef).handle(
    { studentId: STUDENT, ...extra },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.seedStreams(streamOf('active'));
  env.seedStudents(
    studentState('active', {
      steps: [done(STEP_1), issued(STEP_2)],
      currentStepId: STEP_2,
    }),
  );
});

describe('GetStudentProgressUc', () => {
  it('студент в виде и прогресс по снимку потока (1 из 2 шагов)', async () => {
    const res = expectOk(await ask());

    expect(res.student).toMatchObject({ uuid: STUDENT, status: 'active' });
    expect(res.progress?.module).toEqual({
      completed: 1,
      total: 2,
      percent: 50,
    });
    expect(res.progress?.projects).toEqual({
      completed: 0,
      total: 1,
      percent: 0,
    });
    expect(res.progress?.card.moduleProgress).toEqual({
      completed: 1,
      total: 2,
      percent: 50,
    });
    expect(res.progress?.tree.projects).toHaveLength(1);
  });

  it('step и lesson заполняются только при переданных stepId/lessonId', async () => {
    const bare = expectOk(await ask());
    expect(bare.progress?.step).toBeUndefined();
    expect(bare.progress?.lesson).toBeUndefined();

    const full = expectOk(await ask({ stepId: STEP_1, lessonId: LESSON }));
    expect(full.progress?.step).toBeDefined();
    expect(full.progress?.lesson).toMatchObject({
      lessonTitle: 'Урок 1',
      steps: [
        { stepId: STEP_1, status: 'completed', index: 1 },
        { stepId: STEP_2, status: 'current', index: 2 },
      ],
    });
  });

  it('нет потока — студент есть, progress нет', async () => {
    env.seedStudents(
      studentState('active', {
        streamId: '99999999-9999-4999-8999-999999999999',
      }),
    );
    const res = expectOk(await ask());
    expect(res.student.uuid).toBe(STUDENT);
    expect(res.progress).toBeUndefined();
  });

  it('студента нет — STUDENT_NOT_FOUND (not_found, Т9)', async () => {
    const error = expectErr(
      await new GetStudentProgressUc(env.deps, StreamModuleDef).handle(
        { studentId: '99999999-9999-4999-8999-999999999999' },
        owner,
        REQ,
      ),
      'STUDENT_NOT_FOUND',
    );
    expect(error.kind).toBe('not_found');
  });
});

describe('GetStudentProgressUc — отставание в card', () => {
  const HOUR = 60 * 60 * 1000;
  const OTHER_A = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const OTHER_B = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

  it('отставание в card: lagging и часы с последней активности', async () => {
    // Ощутимо ниже 4 суток: отставание даёт только медиана учащихся.
    const now = T0 + 100 * HOUR;
    env = makeEnv(now);
    env.seedStreams(streamOf('active'));
    env.seedStudents(
      studentState('active', {
        steps: [done(STEP_1, T0, T0), issued(STEP_2, T0)],
        currentStepId: STEP_2,
      }),
      studentState('active', {
        uuid: OTHER_A,
        userId: OTHER_A,
        steps: [issued(STEP_1, now - 10 * HOUR)],
      }),
      studentState('active', {
        uuid: OTHER_B,
        userId: OTHER_B,
        steps: [issued(STEP_1, now - 12 * HOUR)],
      }),
    );

    const card = expectOk(await ask()).progress?.card;

    expect(card?.lagLevel).toBe('lagging');
    expect(card?.hoursSinceLastActivity).toBe(100);
  });
});

// Окно возврата на «сейчас»: `session` записи — на `this.now()`. Здесь — только
// транзит времени в обеих ветвях ответа (с потоком и без); правило срока и его
// граница — у `StudentAr.viewAt` (student.ar.test.ts).

describe('GetStudentProgressUc — окно возврата на «сейчас»', () => {
  const LAST = T0 + 10 * MINUTE;
  const UNTIL = LAST + (60 + 180) * MINUTE;
  const autoClosed = () =>
    closedSession(T0, LAST, 'timeout', { lastActionAt: LAST });

  const sessionAt = async (now: number, streamId?: string) => {
    env = makeEnv(now);
    env.seedStreams(streamOf('active'));
    env.seedStudents(
      studentState('active', {
        studySessions: [autoClosed()],
        ...(streamId === undefined ? {} : { streamId }),
      }),
    );
    return expectOk(await ask()).student.session;
  };

  it('срок истёк (поток есть) — returnableUntil нет', async () => {
    const session = await sessionAt(UNTIL + 1);

    expect('returnableUntil' in session).toBe(false);
    expect(session.last?.closedBy).toBe('timeout');
  });

  it('потока нет (ответ без progress): срок истёк — returnableUntil тоже нет', async () => {
    const session = await sessionAt(UNTIL + 1, OTHER_STREAM);

    expect('returnableUntil' in session).toBe(false);
  });
});

// «Ждёт итога» (Д-2): признак домена `StudentProgressDqs.awaitsOutcome()`
// — учится и все шаги снимка пройдены. Он нужен экранам прогресса и хаба,
// чтобы состояние записи не считалось на экране; лежит рядом с `module` внутри
// `progress` (его считает снимок потока): без потока `progress` нет вовсе —
// это проверяет тест «нет потока» выше.
// Правила самого признака — `student-progress.dqs.test.ts`; здесь — что UC его
// отдаёт и для каких записей.

describe('GetStudentProgressUc — «ждёт итога» (awaitsOutcome)', () => {
  const seed = (
    status: StudentState['status'],
    steps: StudentState['steps'],
  ) => {
    env = makeEnv();
    env.seedStreams(streamOf('active'));
    env.seedStudents(studentState(status, { steps }));
  };

  const awaits = async () => expectOk(await ask()).progress?.awaitsOutcome;

  it('учится, пройден не весь снимок (1 из 2 шагов) — не ждёт', async () => {
    seed('active', [done(STEP_1), issued(STEP_2)]);

    expect(await awaits()).toBe(false);
  });

  it('учится, пройдены все шаги снимка, итога нет — ждёт', async () => {
    seed('active', [done(STEP_1), done(STEP_2)]);

    expect(await awaits()).toBe(true);
  });
});

// Дни в обучении (`progress.days`): правило — `StudentProgressDqs.daysInStudy`
// (student-progress.dqs.test.ts); здесь — что UC передаёт зону школы и «сейчас».

describe('GetStudentProgressUc — дни в обучении (days)', () => {
  /** 23:30 по школе (Asia/Oral, UTC+5), день записи; «сейчас» — 00:30 следующего дня. */
  const ENROLLED = Date.UTC(2026, 5, 1, 18, 30);
  const NOW = Date.UTC(2026, 5, 1, 19, 30);

  const daysOf = async (status: StudentState['status']) => {
    env = makeEnv(NOW);
    env.seedStreams(streamOf('active'));
    env.seedStudents(studentState(status, { enrolledAt: ENROLLED }));
    return expectOk(await ask()).progress?.days;
  };

  it('days считается по дням школы: 23:30 и 00:30 — второй день (в UTC был бы первый)', async () => {
    expect(await daysOf('active')).toBe(2);
  });

  it('у заявки поля days нет', async () => {
    expect(await daysOf('requested')).toBeUndefined();
  });
});
