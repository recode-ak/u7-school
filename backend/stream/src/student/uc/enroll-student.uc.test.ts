import { beforeEach, describe, expect, it } from 'bun:test';
import type { ModulePrerequisite } from '@u7-scl/domain/course/contract';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { type Caller, ok } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import {
  attemptState,
  LOCK_WINDOW,
  lockedAttempt,
  MINUTE,
  makeAttemptEnv,
} from './attempts-uc.fixture';
import { EnrollStudentUc } from './enroll-student.uc';
import {
  done,
  MENTOR_ID,
  MODULE,
  mentor,
  OTHER_STREAM,
  owner,
  PREV_MODULE,
  prevStream,
  REQ,
  STEP_1,
  STREAM,
  stranger,
  streamOf,
  studentState,
  T0,
  USER,
} from './student-uc.fixture';

// Перенос `api/student/enroll-student-uc.test.ts`. Порядок отказов: набор →
// ментор → попытки не исчерпаны → активная запись (в том числе в этом же
// потоке) → допуск → нет шагов; курса нет — допуск пропускается; набор должен
// быть открыт (первым). Слово сверяется в `execute` последним: у тех, кому
// записываться нельзя, оно не тратится (Р-7). Неверное слово — исход `ok`
// `wrong_key` с записью попытки в той же единице работы (П-1: отказ UC ничего
// не пишет), блокировка — ошибка `TOO_MANY_ATTEMPTS` без записи. Серия гаснет
// через 15 минут без новой неудачи (П-2); смена слова потока
// (`enrollmentKeyChangedAt`) и успех сбрасывают счёт. Агрегат попыток — свои
// ветки в `enrollment-attempt.ar.test.ts`, правило — в `student.rules.test.ts`.
// Зачисляется субъект вызова, роль STUDENT stream не выдаёт. Допуск — вердикт
// курса (D-65): `passedModuleIds` собирает `PassedModulesDqs` из `advanced`-
// записей и потоков (Т10); сценарии «пройден» — `passed-modules.dqs.test.ts`
// (TST-08). Повтор запроса с тем же `requestId` отсеивает `ModuleFromDef`
// (D-56, сохранённый `ok` не удваивает счёт) — это свойство слоя модуля, не UC.

const KEY = 'секрет';
const WRONG = 'не-то-слово';

let env: ReturnType<typeof makeAttemptEnv>;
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

/** Исход `wrong_key`: ответ без блокировки или с ней, как вернул UC. */
async function wrong(
  input: { enrollmentKey?: string } = { enrollmentKey: WRONG },
  caller: Caller<StreamUser> = owner,
) {
  const res = expectOk(await enroll(input, caller));
  if (res.outcome !== 'wrong_key') throw new Error(`исход ${res.outcome}`);
  return res;
}

/** Поток со словом `KEY` в наборе. */
const keyed = (extra: Partial<Parameters<typeof streamOf>[1]> = {}) =>
  env.seedStreams(streamOf('enrollment', { enrollmentKey: KEY, ...extra }));

/** Записи попыток, записанные UC, по порядку: счёт неудач. */
const failuresWritten = () => env.attempts.saved.map((a) => a.failures);

beforeEach(() => {
  env = makeAttemptEnv();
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
  it('поток не в наборе — STUDENT_ENROLLMENT_CLOSED, студент не создан (матрица статусов — в правиле)', async () => {
    env.seedStreams(streamOf('active'));
    expectErr(await enroll(), 'STUDENT_ENROLLMENT_CLOSED');
    expect(env.ctx.published).toEqual([]);
  });

  it('закрытый набор — раньше кодового слова: слово не тратится, попытки не пишутся', async () => {
    env.seedStreams(streamOf('active', { enrollmentKey: KEY }));
    expectErr(
      await enroll({ enrollmentKey: WRONG }),
      'STUDENT_ENROLLMENT_CLOSED',
    );
    expect(env.attempts.saved).toEqual([]);
  });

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

  it('порядок: активная запись → допуск → нет шагов → слово; пока записываться нельзя, неверное слово не тратится', async () => {
    const LIVE = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    keyed({ contentSnapshot: [] });
    env.seedStudents(studentState('active', { uuid: LIVE }));
    env.prerequisite = ok({ admitted: false, reason: 'closed' });

    expectErr(
      await enroll({ enrollmentKey: WRONG }),
      'STUDENT_ALREADY_STUDYING',
    );

    env.seedStudents(studentState('abandoned', { uuid: LIVE }));
    expectErr(
      await enroll({ enrollmentKey: WRONG }),
      'STUDENT_PREREQUISITE_NOT_PASSED',
    );

    env.prerequisite = ok({ admitted: true });
    expectErr(await enroll({ enrollmentKey: WRONG }), 'STUDENT_NO_STEPS');

    expect(env.attempts.saved).toEqual([]);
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

describe('EnrollStudentUc — неверное слово: исход ok с записью попытки (Р-7, П-1)', () => {
  beforeEach(() => keyed());

  it('первое неверное слово — wrong_key, осталось 2, блокировки нет; студента и событий нет', async () => {
    const res = await wrong();

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect('lockedUntil' in res).toBe(false);
    expect(env.students.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('попытка записана в той же единице работы: пара, счёт 1, момент неудачи — «сейчас»', async () => {
    await wrong();

    expect(env.attempts.saved).toHaveLength(1);
    expect(env.attempts.saved[0]).toMatchObject({
      userId: USER,
      streamId: STREAM,
      failures: 1,
      lastFailureAt: T0,
    });
  });

  it('слово не введено у потока со словом — считается неверным', async () => {
    const res = await wrong({});

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect(failuresWritten()).toEqual([1]);
  });

  it('вторая неудача — осталась одна; запись пары одна, версия растёт', async () => {
    await wrong();

    const second = await wrong();

    expect(second).toEqual({ outcome: 'wrong_key', attemptsLeft: 1 });
    expect(failuresWritten()).toEqual([1, 2]);
    expect(new Set(env.attempts.saved.map((a) => a.uuid)).size).toBe(1);
    expect(env.attempts.saved.map((a) => a.version)).toEqual([1, 2]);
  });

  it('третья неудача — попыток нет, lockedUntil = сейчас + 15 минут (в ответе и в записи)', async () => {
    await wrong();
    await wrong();

    const third = await wrong();

    expect(third).toEqual({
      outcome: 'wrong_key',
      attemptsLeft: 0,
      lockedUntil: T0 + LOCK_WINDOW,
    });
    expect(env.attempts.saved.at(-1)).toMatchObject({
      failures: 3,
      lockedUntil: T0 + LOCK_WINDOW,
    });
    expect(env.students.saved).toEqual([]);
  });

  it('ответ и запись попытки не содержат введённого слова', async () => {
    const res = await wrong({ enrollmentKey: 'вводимое-слово-77' });

    expect(JSON.stringify(res)).not.toContain('вводимое-слово-77');
    expect(JSON.stringify(env.attempts.saved)).not.toContain(
      'вводимое-слово-77',
    );
    expect(JSON.stringify(env.attempts.saved)).not.toContain(KEY);
  });
});

describe('EnrollStudentUc — блокировка: TOO_MANY_ATTEMPTS', () => {
  beforeEach(async () => {
    keyed();
    await wrong();
    await wrong();
    await wrong();
  });

  it('четвёртая попытка — TOO_MANY_ATTEMPTS (conflict) с lockedUntil; ничего не записано', async () => {
    const written = env.attempts.saved.length;

    const error = expectErr(
      await enroll({ enrollmentKey: WRONG }),
      'STUDENT_TOO_MANY_ATTEMPTS',
    );

    expect(error.kind).toBe('conflict');
    expect(error.payload).toEqual({ lockedUntil: T0 + LOCK_WINDOW });
    expect(env.attempts.saved).toHaveLength(written);
    expect(env.students.saved).toEqual([]);
  });

  it('верное слово в блокировке не принимается: запись не создана', async () => {
    expectErr(
      await enroll({ enrollmentKey: KEY }),
      'STUDENT_TOO_MANY_ATTEMPTS',
    );

    expect(env.students.saved).toEqual([]);
  });

  it('за миллисекунду до lockedUntil — всё ещё отказ; в lockedUntil — свободно', async () => {
    env.ctx.setNow(T0 + LOCK_WINDOW - 1);
    expectErr(
      await enroll({ enrollmentKey: KEY }),
      'STUDENT_TOO_MANY_ATTEMPTS',
    );

    env.ctx.setNow(T0 + LOCK_WINDOW);
    await enrolled({ enrollmentKey: KEY });

    expect(env.students.saved).toHaveLength(1);
  });

  it('в момент lockedUntil неверное слово — снова три попытки: осталось 2', async () => {
    env.ctx.setNow(T0 + LOCK_WINDOW);

    const res = await wrong();

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect(env.attempts.saved.at(-1)).toMatchObject({
      failures: 1,
      lastFailureAt: T0 + LOCK_WINDOW,
    });
    expect('lockedUntil' in (env.attempts.saved.at(-1) ?? {})).toBe(false);
  });

  it('после окна три новых неверных слова блокируют снова — на новый срок', async () => {
    const reopened = T0 + LOCK_WINDOW;
    env.ctx.setNow(reopened);
    await wrong();
    await wrong();

    const third = await wrong();

    expect(third).toEqual({
      outcome: 'wrong_key',
      attemptsLeft: 0,
      lockedUntil: reopened + LOCK_WINDOW,
    });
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

    env.seedStreams(streamOf('active', { enrollmentKey: KEY }));
    expectErr(
      await enroll({ enrollmentKey: KEY }),
      'STUDENT_ENROLLMENT_CLOSED',
    );
  });
});

describe('EnrollStudentUc — серия неудач гаснет (П-2)', () => {
  beforeEach(() => keyed());

  it('две неудачи, потом пауза 15 минут — следующая неудача первая серии, а не третья', async () => {
    await wrong();
    env.ctx.setNow(T0 + MINUTE);
    await wrong();

    env.ctx.setNow(T0 + MINUTE + LOCK_WINDOW);
    const res = await wrong();

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect(env.attempts.saved.at(-1)).toMatchObject({ failures: 1 });
  });

  it('паузы короче окна серию не рвут: неудачи в 0, 10 и 20 минут — третья блокирует', async () => {
    await wrong();
    env.ctx.setNow(T0 + 10 * MINUTE);
    await wrong();
    env.ctx.setNow(T0 + 20 * MINUTE);

    const third = await wrong();

    expect(third).toEqual({
      outcome: 'wrong_key',
      attemptsLeft: 0,
      lockedUntil: T0 + 20 * MINUTE + LOCK_WINDOW,
    });
  });
});

describe('EnrollStudentUc — успех и смена слова сбрасывают счёт', () => {
  it('верное слово после двух неудач — enrolled; запись попыток обнулена', async () => {
    keyed();
    await wrong();
    await wrong();

    await enrolled({ enrollmentKey: KEY });

    expect(env.attempts.saved.at(-1)).toMatchObject({ failures: 0 });
    expect('lockedUntil' in (env.attempts.saved.at(-1) ?? {})).toBe(false);
    expect(env.students.saved).toHaveLength(1);
  });

  it('успех без неудач ничего не пишет в попытки: у потока без слова записей нет', async () => {
    await enrolled();

    expect(env.attempts.saved).toEqual([]);
  });

  it('поток без слова: слово во входе не нужно и не считается, записей попыток нет', async () => {
    await enrolled({ enrollmentKey: WRONG });

    expect(env.attempts.saved).toEqual([]);
  });

  it('верное слово сразу — запись попыток не создаётся', async () => {
    keyed();

    await enrolled({ enrollmentKey: KEY });

    expect(env.attempts.saved).toEqual([]);
  });

  it('слово заменили после блокировки: старое слово — снова неверное с 2 попытками, новое — записывает', async () => {
    keyed();
    await wrong();
    await wrong();
    await wrong();
    env.ctx.setNow(T0 + 5 * MINUTE);
    expectErr(
      await enroll({ enrollmentKey: KEY }),
      'STUDENT_TOO_MANY_ATTEMPTS',
    );

    keyed({
      enrollmentKey: 'новое',
      enrollmentKeyChangedAt: T0 + MINUTE,
    });

    const res = await wrong({ enrollmentKey: KEY });
    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    await enrolled({ enrollmentKey: 'новое' });
  });

  it('слово сняли после блокировки: запись свободная — зачисление без слова', async () => {
    keyed();
    await wrong();
    await wrong();
    await wrong();
    env.seedStreams(
      streamOf('enrollment', { enrollmentKeyChangedAt: T0 + MINUTE }),
    );
    env.ctx.setNow(T0 + 2 * MINUTE);

    await enrolled();
  });

  it('неудачи после смены слова считаются как обычно', async () => {
    keyed({ enrollmentKeyChangedAt: T0 - MINUTE });

    expect(await wrong()).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
    expect(await wrong()).toEqual({ outcome: 'wrong_key', attemptsLeft: 1 });
  });
});

describe('EnrollStudentUc — разные пары независимы', () => {
  beforeEach(() => {
    keyed();
    env.seedStreams(
      streamOf('enrollment', {
        uuid: OTHER_STREAM,
        enrollmentKey: KEY,
      }),
    );
  });

  it('блокировка человека в одном потоке не закрывает ему другой поток', async () => {
    await wrong();
    await wrong();
    await wrong();

    const res = expectOk(
      await uc().handle(
        { streamId: OTHER_STREAM, enrollmentKey: WRONG },
        owner,
        REQ,
      ),
    );

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
  });

  it('блокировка одного человека не закрывает поток другому', async () => {
    await wrong();
    await wrong();
    await wrong();

    const res = await wrong({ enrollmentKey: WRONG }, stranger);

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 2 });
  });

  it('заранее записанная блокировка другой пары не мешает', async () => {
    env.attempts.seed(
      lockedAttempt(T0, {
        userId: crypto.randomUUID(),
        uuid: crypto.randomUUID(),
      }),
    );

    await enrolled({ enrollmentKey: KEY });
  });
});

describe('EnrollStudentUc — запись попыток, заведённая заранее', () => {
  it('неудача дописывается в существующую запись пары, а не в новую', async () => {
    keyed();
    env.attempts.seed(attemptState({ failures: 1, lastFailureAt: T0 }));
    env.ctx.setNow(T0 + MINUTE);

    const res = await wrong();

    expect(res).toEqual({ outcome: 'wrong_key', attemptsLeft: 1 });
    expect(env.attempts.saved).toHaveLength(1);
    expect(env.attempts.saved[0]).toMatchObject({
      uuid: attemptState().uuid,
      failures: 2,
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
