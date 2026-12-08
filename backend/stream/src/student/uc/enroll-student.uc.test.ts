import { beforeEach, describe, expect, it } from 'bun:test';
import type { ModulePrerequisite } from '@u7-scl/domain/course/contract';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { type Caller, ok } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import {
  attemptState,
  LOCK_WINDOW,
  lockedAttempt,
  MINUTE,
} from '../../enrollment-attempt/attempts-uc.fixture';
import { EnrollmentAttemptId } from '../../enrollment-attempt/enrollment-attempt-id';
import type { StreamUser } from '../../stream.module';
import { EnrollStudentUc } from './enroll-student.uc';
import {
  done,
  MENTOR_ID,
  MODULE,
  makeEnv,
  mentor,
  OTHER_STREAM,
  owner,
  PREV_MODULE,
  prevStream,
  REQ,
  STEP_1,
  STREAM,
  streamOf,
  studentState,
  T0,
  USER,
} from './student-uc.fixture';

// Перенос `api/student/enroll-student-uc.test.ts`. Порядок отказов: поток
// открыт (набор или идёт; завершённый и архивный — отказ) → ментор → выбывший
// из этого потока → ждущая заявка → попытки не исчерпаны → живая запись (в
// том числе в этом же потоке) → допуск → нет шагов; курса нет — допуск
// пропускается. Слово сверяется в `execute` последним: у тех, кому
// записываться нельзя, оно не тратится. Поток в наборе — исход `enrolled`;
// идущий поток — исход `requested` (запись-заявка без шагов, решает ментор). На потоке со словом запись пары
// пишется при любом исходе и раньше студента: параллельные попытки
// сталкиваются на версии записи. Неверное слово — исход `ok` `wrong_key`
// (отказ UC ничего не пишет), блокировка — ошибка `TOO_MANY_ATTEMPTS`
// без записи. Счёт, затухание серии и границы блокировки — в
// `enrollment-attempt.ar.test.ts`, правило — в `student.rules.test.ts`; здесь
// только то, что делает UC: исход, запись в UoW, порядок, передача данных.
// Зачисляется субъект вызова, роль STUDENT stream не выдаёт. Допуск — вердикт
// курса (D-65): `passedModuleIds` собирает `PassedModulesDqs` из `advanced`-
// записей и потоков (Т10); сценарии «пройден» — `passed-modules.dqs.test.ts`
// (TST-08). Повтор запроса с тем же `requestId` отсеивает `ModuleFromDef`
// (D-56, сохранённый `ok` не удваивает счёт) — это свойство слоя модуля, не UC.

const KEY = 'секрет';
const WRONG = 'не-то-слово';

let env: ReturnType<typeof makeEnv>;
const uc = () => new EnrollStudentUc(env.deps, StreamModuleDef);
const enroll = (
  input: { enrollmentKey?: string } = {},
  caller: Caller<StreamUser> = owner,
) => uc().handle({ streamId: STREAM, ...input }, caller, REQ);

/** Успешная запись: исход `enrolled` и id созданного студента. */
async function enrolled(
  input: { enrollmentKey?: string } = {},
  caller: Caller<StreamUser> = owner,
): Promise<string> {
  const res = expectOk(await enroll(input, caller));
  if (res.outcome !== 'enrolled') throw new Error(`исход ${res.outcome}`);
  return res.studentId;
}

/** Заявка в идущий поток: исход `requested` и id созданной записи. */
async function requested(
  input: { enrollmentKey?: string } = {},
  caller: Caller<StreamUser> = owner,
): Promise<string> {
  const res = expectOk(await enroll(input, caller));
  if (res.outcome !== 'requested') throw new Error(`исход ${res.outcome}`);
  return res.studentId;
}

/** Исход `wrong_key`: ответ без блокировки или с ней, как вернул UC. */
async function wrong(
  input: { enrollmentKey?: string } = { enrollmentKey: WRONG },
  caller: Caller<StreamUser> = owner,
) {
  const res = expectOk(await enroll(input, caller));
  if (res.outcome !== 'wrong_key') throw new Error(`исход ${res.outcome}`);
  return res;
}

/** Идущий поток (`active`), со словом `KEY`, если не отключено. */
const running = (extra: Partial<Parameters<typeof streamOf>[1]> = {}) =>
  env.seedStreams(streamOf('active', extra));

/** Поток со словом `KEY` в наборе. */
const keyed = (extra: Partial<Parameters<typeof streamOf>[1]> = {}) =>
  env.seedStreams(streamOf('enrollment', { enrollmentKey: KEY, ...extra }));

/** Агрегаты, записанные последней единицей работы, по порядку записи. */
const writtenAggregates = () =>
  (env.ctx.oplog.records.at(-1)?.writes ?? []).map((w) => w.aggregate);

beforeEach(() => {
  env = makeEnv();
  env.seedStreams(streamOf('enrollment'));
  env.seedStudents();
});

describe('EnrollStudentUc — успех', () => {
  it('создаёт студента enrolled: userId — субъект, шагов нет, currentStepId — первый шаг', async () => {
    const studentId = await enrolled();

    const saved = env.students.restoredOrThrow(studentId).snapshot();
    expect(saved).toMatchObject({
      streamId: STREAM,
      userId: USER,
      status: 'enrolled',
      currentStepId: STEP_1,
      steps: [],
      enrolledAt: env.ctx.app.clock(),
    });
  });

  it('событие enrolled { studentId, userId, streamId, moduleId } — единственное', async () => {
    const studentId = await enrolled();

    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.enrolled',
        { studentId, userId: USER, streamId: STREAM, moduleId: MODULE },
      ],
    ]);
  });

  it('допуск спрашивают у курса по модулю потока', async () => {
    expectOk(await enroll());

    expect(env.course.received.map((c) => [c.def.name, c.input])).toEqual([
      ['getModulePrerequisite', { moduleId: MODULE, passedModuleIds: [] }],
    ]);
  });

  it('выход — исход enrolled с id студента', async () => {
    const res = expectOk(await enroll());

    expect(env.students.saved).toHaveLength(1);
    const saved = env.students.saved[0];
    if (!saved) throw new Error('студент не записан');
    expect(res).toEqual({ outcome: 'enrolled', studentId: saved.uuid });
  });

  it('другой пользователь, чужой userId во входе игнорируется (С3)', async () => {
    const res = expectOk(
      await uc().handle(
        { streamId: STREAM, userId: crypto.randomUUID() } as never,
        owner,
        REQ,
      ),
    );
    if (res.outcome !== 'enrolled') throw new Error(`исход ${res.outcome}`);
    expect(env.students.restoredOrThrow(res.studentId).snapshot().userId).toBe(
      USER,
    );
  });
});

describe('EnrollStudentUc — отказы', () => {
  // Прежний тест «поток не в наборе — отказ» (`active`) отменён входом в идущий
  // поток (ФР-1): `active` теперь — заявка (блок ниже); отказ — у завершённого и архивного.
  it.each(['completed', 'archived'] as const)(
    'поток в статусе %s — STUDENT_ENROLLMENT_CLOSED, студент и событие не созданы',
    async (status) => {
      env.seedStreams(streamOf(status));
      const error = expectErr(await enroll(), 'STUDENT_ENROLLMENT_CLOSED');
      expect(error.kind).toBe('conflict');
      expect(env.students.saved).toEqual([]);
      expect(env.ctx.published).toEqual([]);
    },
  );

  it.each(['completed', 'archived'] as const)(
    'закрытый поток (%s) — раньше кодового слова: слово не тратится, попытки не пишутся',
    async (status) => {
      env.seedStreams(streamOf(status, { enrollmentKey: KEY }));
      expectErr(
        await enroll({ enrollmentKey: WRONG }),
        'STUDENT_ENROLLMENT_CLOSED',
      );
      expect(env.attempts.saved).toEqual([]);
    },
  );

  it('ментор потока записывается в свой поток — STUDENT_MENTOR_CANNOT_ENROLL, студента и события нет', async () => {
    expectErr(await enroll({}, mentor), 'STUDENT_MENTOR_CANNOT_ENROLL');

    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('потока нет — STREAM_NOT_FOUND { streamId }', async () => {
    const other = '99999999-9999-4999-8999-999999999999';
    const res = await uc().handle({ streamId: other }, owner, REQ);
    const error = expectErr(res, 'STREAM_NOT_FOUND');
    expect(error.kind).toBe('not_found');
    expect(error.payload).toEqual({ streamId: other });
  });

  it('порядок: закрыт → ментор → выбывший → ждущая заявка → блокировка → живая запись → допуск → нет шагов → слово; пока записываться нельзя, неверное слово не тратится', async () => {
    const LEFT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    const PENDING = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
    const LIVE = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
    env.seedStreams(
      streamOf('completed', { enrollmentKey: KEY, contentSnapshot: [] }),
      streamOf('enrollment', { uuid: OTHER_STREAM }),
    );
    env.seedStudents(
      studentState('abandoned', { uuid: LEFT }),
      studentState('requested', { uuid: PENDING }),
      studentState('active', { uuid: LIVE, streamId: OTHER_STREAM }),
    );
    env.attempts.seed(lockedAttempt(T0));
    env.prerequisite = ok({ admitted: false, reason: 'closed' });
    const word = { enrollmentKey: WRONG };

    expectErr(await enroll(word, mentor), 'STUDENT_ENROLLMENT_CLOSED');

    running({ enrollmentKey: KEY, contentSnapshot: [] });
    expectErr(await enroll(word, mentor), 'STUDENT_MENTOR_CANNOT_ENROLL');

    expectErr(await enroll(word), 'STUDENT_LEFT_THIS_STREAM');

    env.seedStudents(studentState('declined', { uuid: LEFT }));
    expectErr(await enroll(word), 'STUDENT_REQUEST_PENDING');

    env.seedStudents(studentState('declined', { uuid: PENDING }));
    expectErr(await enroll(word), 'STUDENT_TOO_MANY_ATTEMPTS');

    env.attempts.seed(attemptState());
    expectErr(await enroll(word), 'STUDENT_ALREADY_STUDYING');

    env.seedStudents(
      studentState('abandoned', { uuid: LIVE, streamId: OTHER_STREAM }),
    );
    expectErr(await enroll(word), 'STUDENT_PREREQUISITE_NOT_PASSED');

    env.prerequisite = ok({ admitted: true });
    expectErr(await enroll(word), 'STUDENT_NO_STEPS');

    expect(env.attempts.saved).toEqual([]);
    expect(env.students.saved).toEqual([]);
  });

  it('ментор потока с неверным словом — MENTOR_CANNOT_ENROLL: слово не тратится', async () => {
    keyed();

    expectErr(
      await enroll({ enrollmentKey: WRONG }, mentor),
      'STUDENT_MENTOR_CANNOT_ENROLL',
    );

    expect(env.attempts.saved).toEqual([]);
  });
});

describe('EnrollStudentUc — идущий поток: заявка (ФР-1)', () => {
  it('поток со словом, слово верное — исход requested со studentId; студент requested без шагов, enrolledAt — момент подачи', async () => {
    running({ enrollmentKey: KEY });

    const studentId = await requested({ enrollmentKey: KEY });

    expect(env.students.restoredOrThrow(studentId).snapshot()).toMatchObject({
      streamId: STREAM,
      userId: USER,
      status: 'requested',
      currentStepId: STEP_1,
      steps: [],
      enrolledAt: env.ctx.app.clock(),
    });
  });

  it('событие — только requested { studentId, userId, streamId }; enrolled не публикуется', async () => {
    running({ enrollmentKey: KEY });

    const studentId = await requested({ enrollmentKey: KEY });

    expect(env.ctx.published.map((e) => [e.name, e.payload])).toEqual([
      [
        'stream.student.requested',
        { studentId, userId: USER, streamId: STREAM },
      ],
    ]);
  });

  it('верное слово: запись пары обнулена и зарегистрирована раньше студента', async () => {
    running({ enrollmentKey: KEY });
    env.attempts.seed(attemptState({ failures: 2, lastFailureAt: T0 }));
    env.ctx.setNow(T0 + MINUTE);

    await requested({ enrollmentKey: KEY });

    expect(env.attempts.saved).toHaveLength(1);
    expect(env.attempts.saved[0]).toMatchObject({ failures: 0, version: 1 });
    expect(env.students.saved).toHaveLength(1);
    expect(writtenAggregates()).toEqual(['enrollment-attempt', 'student']);
  });

  it('поток без слова — заявка без слова, записи пары нет', async () => {
    running();

    const studentId = await requested();

    expect(env.students.restoredOrThrow(studentId).snapshot().status).toBe(
      'requested',
    );
    expect(env.attempts.saved).toEqual([]);
    expect(writtenAggregates()).toEqual(['student']);
  });

  it('выход — исход requested с id студента', async () => {
    running();

    const res = expectOk(await enroll());

    const saved = env.students.saved[0];
    if (!saved) throw new Error('студент не записан');
    expect(res).toEqual({ outcome: 'requested', studentId: saved.uuid });
  });

  it('неверное слово — wrong_key, попытка учтена, студента и событий нет', async () => {
    running({ enrollmentKey: KEY });

    const res = await wrong();

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect(env.attempts.saved).toHaveLength(1);
    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('третье неверное слово в идущем потоке — блокировка, как в наборе', async () => {
    running({ enrollmentKey: KEY });
    env.attempts.seed(attemptState({ failures: 2, lastFailureAt: T0 }));
    env.ctx.setNow(T0 + MINUTE);

    const res = await wrong();

    expect(res).toEqual({
      outcome: 'wrong_key',
      attemptsLeft: 0,
      lockedUntil: T0 + MINUTE + LOCK_WINDOW,
    });
  });

  it('поток в наборе по-прежнему даёт исход enrolled и событие enrolled', async () => {
    keyed();

    const studentId = await enrolled({ enrollmentKey: KEY });

    expect(env.ctx.published.map((e) => e.name)).toEqual([
      'stream.student.enrolled',
    ]);
    expect(env.students.restoredOrThrow(studentId).snapshot().status).toBe(
      'enrolled',
    );
  });

  it('ждущая заявка в этом потоке — STUDENT_REQUEST_PENDING (conflict), ничего не записано, слово не тратится', async () => {
    running({ enrollmentKey: KEY });
    env.seedStudents(studentState('requested'));

    for (const enrollmentKey of [WRONG, KEY]) {
      const error = expectErr(
        await enroll({ enrollmentKey }),
        'STUDENT_REQUEST_PENDING',
      );
      expect(error.kind).toBe('conflict');
    }

    expect(env.attempts.saved).toEqual([]);
    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('отклонённая заявка в этом потоке — новая запись requested, в потоке две записи', async () => {
    running();
    env.seedStudents(studentState('declined'));

    const studentId = await requested();

    expect(studentId).not.toBe(studentState('declined').uuid);
    const inStream = env.rows().filter((s) => s.belongsToStream(STREAM));
    expect(inStream.map((s) => s.snapshot().status).sort()).toEqual([
      'declined',
      'requested',
    ]);
  });

  it('заявка в потоке A не мешает записи в поток B в наборе — enrolled', async () => {
    env.seedStreams(streamOf('active', { uuid: OTHER_STREAM }));
    env.seedStudents(studentState('requested', { streamId: OTHER_STREAM }));

    const studentId = await enrolled();

    expect(env.students.restoredOrThrow(studentId).snapshot().status).toBe(
      'enrolled',
    );
  });

  it('живая запись в другом потоке — STUDENT_ALREADY_STUDYING и для идущего потока', async () => {
    running();
    env.seedStreams(streamOf('enrollment', { uuid: OTHER_STREAM }));
    env.seedStudents(studentState('active', { streamId: OTHER_STREAM }));

    expectErr(await enroll(), 'STUDENT_ALREADY_STUDYING');
    expect(env.students.saved).toEqual([]);
  });

  it('ментор потока в идущем потоке — STUDENT_MENTOR_CANNOT_ENROLL', async () => {
    running();

    expectErr(await enroll({}, mentor), 'STUDENT_MENTOR_CANNOT_ENROLL');
    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('поток без шагов в идущем потоке — STUDENT_NO_STEPS', async () => {
    running({ contentSnapshot: [] });

    expectErr(await enroll(), 'STUDENT_NO_STEPS');
  });

  it('допуск к модулю проверяется при подаче заявки', async () => {
    running();
    env.prerequisite = ok({ admitted: false, reason: 'closed' });

    expectErr(await enroll(), 'STUDENT_PREREQUISITE_NOT_PASSED');
  });
});

describe('EnrollStudentUc — выбывший из этого потока (ФР-7, критерий 5)', () => {
  const LEFT = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

  it.each(['enrollment', 'active'] as const)(
    'слово потока (%s) от выбывшего — STUDENT_LEFT_THIS_STREAM (conflict), новой записи нет, попытка не записана',
    async (status) => {
      env.seedStreams(streamOf(status, { enrollmentKey: KEY }));
      env.seedStudents(
        studentState('abandoned', {
          uuid: LEFT,
          abandonDetails: { who: 'self', cause: 'voluntary' },
        }),
      );

      for (const enrollmentKey of [WRONG, KEY]) {
        const error = expectErr(
          await enroll({ enrollmentKey }),
          'STUDENT_LEFT_THIS_STREAM',
        );
        expect(error.kind).toBe('conflict');
      }

      expect(env.students.saved).toEqual([]);
      expect(env.attempts.saved).toEqual([]);
      expect(env.ctx.published).toEqual([]);
    },
  );

  it('старая запись abandoned без abandonDetails блокирует так же', async () => {
    running();
    env.seedStudents(studentState('abandoned', { uuid: LEFT }));

    expectErr(await enroll(), 'STUDENT_LEFT_THIS_STREAM');
  });

  it('выбыл из другого потока — запись в этот поток возможна', async () => {
    env.seedStudents(studentState('abandoned', { streamId: OTHER_STREAM }));

    await enrolled();
  });
});

describe('EnrollStudentUc — неверное слово: исход ok с записью пары', () => {
  beforeEach(() => keyed());

  it('первое неверное слово — wrong_key, осталось 2; запись пары создана по id пары; студента и событий нет', async () => {
    const res = await wrong();

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect('lockedUntil' in res).toBe(false);
    expect(env.attempts.saved).toHaveLength(1);
    expect(env.attempts.saved[0]).toMatchObject({
      uuid: EnrollmentAttemptId.of({ userId: USER, streamId: STREAM }),
      userId: USER,
      streamId: STREAM,
      failures: 1,
      lastFailureAt: T0,
    });
    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('слово не введено у потока со словом — считается неверным', async () => {
    const res = await wrong({});

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect(env.attempts.saved.map((a) => a.failures)).toEqual([1]);
  });

  it('запись пары, заведённая заранее, находится по паре: неудача дописывается в неё, а не в новую', async () => {
    env.attempts.seed(attemptState({ failures: 1, lastFailureAt: T0 }));
    env.ctx.setNow(T0 + MINUTE);

    const res = await wrong();

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 1 });
    expect(env.attempts.saved).toHaveLength(1);
    expect(env.attempts.saved[0]).toMatchObject({
      uuid: attemptState().uuid,
      failures: 2,
      version: 1,
    });
  });

  it('исход третьего неверного слова несёт lockedUntil — в ответе и в записи', async () => {
    env.attempts.seed(attemptState({ failures: 2, lastFailureAt: T0 }));
    env.ctx.setNow(T0 + MINUTE);

    const res = await wrong();

    expect(res).toEqual({
      outcome: 'wrong_key',
      attemptsLeft: 0,
      lockedUntil: T0 + MINUTE + LOCK_WINDOW,
    });
    expect(env.attempts.saved.at(-1)).toMatchObject({
      failures: 3,
      lockedUntil: T0 + MINUTE + LOCK_WINDOW,
    });
  });

  it('ответ и запись пары не содержат введённого слова и слова потока', async () => {
    const res = await wrong({ enrollmentKey: 'вводимое-слово-77' });

    expect(JSON.stringify(res)).not.toContain('вводимое-слово-77');
    expect(JSON.stringify(env.attempts.saved)).not.toContain(
      'вводимое-слово-77',
    );
    expect(JSON.stringify(env.attempts.saved)).not.toContain(KEY);
  });
});

describe('EnrollStudentUc — блокировка: TOO_MANY_ATTEMPTS', () => {
  beforeEach(() => {
    keyed();
    env.attempts.seed(lockedAttempt(T0));
  });

  it('неверное и верное слово — TOO_MANY_ATTEMPTS (conflict) с lockedUntil; ничего не записано', async () => {
    for (const enrollmentKey of [WRONG, KEY]) {
      const error = expectErr(
        await enroll({ enrollmentKey }),
        'STUDENT_TOO_MANY_ATTEMPTS',
      );

      expect(error.kind).toBe('conflict');
      expect(error.payload).toEqual({ lockedUntil: T0 + LOCK_WINDOW });
    }

    expect(env.attempts.saved).toEqual([]);
    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('блокировка раньше допуска и живой записи, но после набора и ментора', async () => {
    env.seedStudents(studentState('active'));
    expectErr(
      await enroll({ enrollmentKey: KEY }),
      'STUDENT_TOO_MANY_ATTEMPTS',
    );

    env.attempts.seed(
      lockedAttempt(T0, { uuid: crypto.randomUUID(), userId: MENTOR_ID }),
    );
    expectErr(
      await enroll({ enrollmentKey: KEY }, mentor),
      'STUDENT_MENTOR_CANNOT_ENROLL',
    );

    env.seedStreams(streamOf('completed', { enrollmentKey: KEY }));
    expectErr(
      await enroll({ enrollmentKey: KEY }),
      'STUDENT_ENROLLMENT_CLOSED',
    );
  });

  it('в идущем потоке блокировка действует так же: TOO_MANY_ATTEMPTS с lockedUntil, ничего не записано', async () => {
    running({ enrollmentKey: KEY });

    for (const enrollmentKey of [WRONG, KEY]) {
      const error = expectErr(
        await enroll({ enrollmentKey }),
        'STUDENT_TOO_MANY_ATTEMPTS',
      );
      expect(error.payload).toEqual({ lockedUntil: T0 + LOCK_WINDOW });
    }

    expect(env.attempts.saved).toEqual([]);
    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  // Один `enrollmentKeyChangedAt` потока уходит и в правило `attemptsAvailable`,
  // и в `record`: блокировка и неудачи до смены слова не считаются.
  it('время смены слова потока передаётся и в правило, и в запись: блокировка прежнего слова снята, неудача — первая серии', async () => {
    keyed({ enrollmentKey: 'новое', enrollmentKeyChangedAt: T0 + MINUTE });
    env.ctx.setNow(T0 + 5 * MINUTE);

    const res = await wrong({ enrollmentKey: KEY });

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect(env.attempts.saved.at(-1)).toMatchObject({
      failures: 1,
      lastFailureAt: T0 + 5 * MINUTE,
    });
    expect('lockedUntil' in (env.attempts.saved.at(-1) ?? {})).toBe(false);
  });
});

describe('EnrollStudentUc — верное слово: запись пары обнуляется и пишется раньше студента', () => {
  it('после двух неудач — enrolled; серия обнулена; запись пары зарегистрирована раньше студента', async () => {
    keyed();
    env.attempts.seed(attemptState({ failures: 2, lastFailureAt: T0 }));
    env.ctx.setNow(T0 + MINUTE);

    await enrolled({ enrollmentKey: KEY });

    expect(env.attempts.saved).toHaveLength(1);
    expect(env.attempts.saved[0]).toMatchObject({
      failures: 0,
      updatedAt: T0 + MINUTE,
      version: 1,
    });
    expect('lastFailureAt' in (env.attempts.saved[0] ?? {})).toBe(false);
    expect('lockedUntil' in (env.attempts.saved[0] ?? {})).toBe(false);
    expect(env.students.saved).toHaveLength(1);
    expect(writtenAggregates()).toEqual(['enrollment-attempt', 'student']);
  });

  it('у пары без записи — запись создана и сохранена (failures 0) и зарегистрирована раньше студента', async () => {
    keyed();

    await enrolled({ enrollmentKey: KEY });

    expect(env.attempts.saved).toHaveLength(1);
    expect(env.attempts.saved[0]).toMatchObject({
      uuid: EnrollmentAttemptId.of({ userId: USER, streamId: STREAM }),
      userId: USER,
      streamId: STREAM,
      failures: 0,
    });
    expect(writtenAggregates()).toEqual(['enrollment-attempt', 'student']);
  });

  it('поток без слова: слово во входе не нужно и не считается, записи пары нет', async () => {
    await enrolled({ enrollmentKey: WRONG });

    expect(env.attempts.saved).toEqual([]);
    expect(writtenAggregates()).toEqual(['student']);
  });
});

// запись пары без записи создаётся с одним id — параллельные попытки
// сталкиваются на создании (`VERSION_CONFLICT`), а не проверяют слова каждая
// отдельно. Вызовы одной формы доходят до записи в ногу: в фейке это
// воспроизводит гонку; боевой репозиторий — `runners/assembly/tests/u7-app.student.test.ts`.
describe('EnrollStudentUc — гонка первой пачки на паре без записи', () => {
  it('несколько неверных слов и верное параллельно — успешна не больше одной команды, остальные VERSION_CONFLICT', async () => {
    keyed();

    const results = await Promise.all([
      enroll({ enrollmentKey: 'a1' }),
      enroll({ enrollmentKey: 'a2' }),
      enroll({ enrollmentKey: KEY }),
      enroll({ enrollmentKey: 'a3' }),
    ]);

    const succeeded = results.filter((r) => r.ok);
    expect(succeeded.length).toBeLessThanOrEqual(1);
    expect(
      results.filter((r) => !r.ok).map((r) => (r.ok ? '' : r.error.code)),
    ).toEqual(
      Array(results.length - succeeded.length).fill('VERSION_CONFLICT'),
    );
    expect(env.attempts.saved).toHaveLength(succeeded.length);
    expect(env.students.saved.length).toBeLessThanOrEqual(1);
  });
});

describe('EnrollStudentUc — разные пары независимы', () => {
  it('блокировка той же пары в другом потоке и другого человека в этом потоке не мешает: пара ищется по обоим полям', async () => {
    keyed();
    env.seedStreams(
      streamOf('enrollment', { uuid: OTHER_STREAM, enrollmentKey: KEY }),
    );
    env.attempts.seed(
      lockedAttempt(T0, { uuid: crypto.randomUUID(), streamId: OTHER_STREAM }),
      lockedAttempt(T0, { uuid: crypto.randomUUID(), userId: MENTOR_ID }),
    );

    const res = await wrong();

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect(env.attempts.saved).toHaveLength(1);
    expect(env.attempts.saved[0]).toMatchObject({
      userId: USER,
      streamId: STREAM,
    });
  });
});

describe('EnrollStudentUc — допуск к модулю (вердикт курса)', () => {
  const verdicts: [string, ModulePrerequisite, string][] = [
    ['closed', { admitted: false, reason: 'closed' }, 'предыдущий'],
    [
      'previous-not-passed',
      { admitted: false, reason: 'previous-not-passed', title: 'Основы' },
      'Основы',
    ],
  ];

  it.each(verdicts)(
    '%s — STUDENT_PREREQUISITE_NOT_PASSED { moduleTitle }',
    async (_, verdict, moduleTitle) => {
      env.prerequisite = ok(verdict);

      const error = expectErr(
        await enroll(),
        'STUDENT_PREREQUISITE_NOT_PASSED',
      );

      expect(error.payload).toEqual({ moduleTitle });
    },
  );
});

describe('EnrollStudentUc — passedModuleIds в вызове курса (Т10)', () => {
  const notPassed = {
    admitted: false,
    reason: 'previous-not-passed',
    title: 'Основы',
  } as const;
  const asked = () =>
    env.course.received.map((c) => c.input as { passedModuleIds: string[] });

  it('advanced в потоке предыдущего модуля — модуль в passedModuleIds, допуск есть', async () => {
    env.prerequisite = ok(notPassed);
    env.seedStreams(prevStream());
    env.seedStudents(
      studentState('advanced', {
        uuid: crypto.randomUUID(),
        streamId: OTHER_STREAM,
        steps: [done(STEP_1)],
      }),
    );

    expectOk(await enroll());

    expect(asked().map((i) => i.passedModuleIds)).toEqual([[PREV_MODULE]]);
  });

  it('записей нет — passedModuleIds пуст, отказ', async () => {
    env.prerequisite = ok(notPassed);

    expectErr(await enroll(), 'STUDENT_PREREQUISITE_NOT_PASSED');

    expect(asked().map((i) => i.passedModuleIds)).toEqual([[]]);
  });
});
