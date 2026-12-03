import { beforeEach, describe, expect, it } from 'bun:test';
import {
  GetEnrollmentAttemptsUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import {
  attemptState,
  LOCK_WINDOW,
  lockedAttempt,
  MINUTE,
  makeAttemptEnv,
} from '../../student/uc/attempts-uc.fixture';
import {
  OTHER_ID,
  OTHER_STREAM,
  owner,
  REQ,
  STREAM,
  stranger,
  streamOf,
  T0,
} from '../../student/uc/student-uc.fixture';
import { GetEnrollmentAttemptsUc } from './get-enrollment-attempts.uc';

// Чтение попыток для экрана записи (Р-7): «сколько попыток осталось и до
// какого времени закрыта запись» — для вызывающего и потока, на момент «сейчас»
// (часы — `env.ctx.setNow`). Сам счёт и серия — `enrollment-attempt.ar.test.ts`;
// здесь — выбор записи пары, граница времени и смены слова, отказ по потоку.
// Записи нет — три попытки: поток без слова записей не заводит. Читает, а не
// пишет.

let env: ReturnType<typeof makeAttemptEnv>;
const ask = (caller: Caller<StreamUser> = owner, streamId = STREAM) =>
  new GetEnrollmentAttemptsUc(env.deps, StreamModuleDef).handle(
    { streamId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeAttemptEnv();
  env.seedStreams(streamOf('enrollment', { enrollmentKey: 'секрет' }));
});

describe('GetEnrollmentAttemptsUc — Def', () => {
  it('query для пользователя, видна, всем вошедшим', () => {
    expect(GetEnrollmentAttemptsUcDef).toMatchObject({
      name: 'getEnrollmentAttempts',
      type: 'query',
      callers: ['user'],
      visible: true,
    });
  });
});

describe('GetEnrollmentAttemptsUc — ответ', () => {
  it('записи попыток нет — три попытки, блокировки нет', async () => {
    const res = expectOk(await ask());

    expect(res).toEqual({ attemptsLeft: 3 });
    expect('lockedUntil' in res).toBe(false);
  });

  it.each([
    [1, 2],
    [2, 1],
  ])('неудач %d в серии — осталось %d', async (failures, left) => {
    env.attempts.seed(attemptState({ failures, lastFailureAt: T0 }));
    env.ctx.setNow(T0 + MINUTE);

    expect(expectOk(await ask())).toEqual({ attemptsLeft: left });
  });

  it('блокировка — попыток 0 и lockedUntil', async () => {
    env.attempts.seed(lockedAttempt(T0));
    env.ctx.setNow(T0 + MINUTE);

    expect(expectOk(await ask())).toEqual({
      attemptsLeft: 0,
      lockedUntil: T0 + LOCK_WINDOW,
    });
  });

  it('за миллисекунду до lockedUntil — блокировка, в lockedUntil — три попытки без lockedUntil', async () => {
    env.attempts.seed(lockedAttempt(T0));

    env.ctx.setNow(T0 + LOCK_WINDOW - 1);
    expect(expectOk(await ask())).toEqual({
      attemptsLeft: 0,
      lockedUntil: T0 + LOCK_WINDOW,
    });

    env.ctx.setNow(T0 + LOCK_WINDOW);
    const free = expectOk(await ask());
    expect(free).toEqual({ attemptsLeft: 3 });
    expect('lockedUntil' in free).toBe(false);
  });

  it('серия погасла: две неудачи ≥ 15 минут назад — снова три попытки', async () => {
    env.attempts.seed(attemptState({ failures: 2, lastFailureAt: T0 }));
    env.ctx.setNow(T0 + LOCK_WINDOW);

    expect(expectOk(await ask())).toEqual({ attemptsLeft: 3 });
  });

  it('слово потока сменили после неудач — неудачи не считаются', async () => {
    env.attempts.seed(lockedAttempt(T0));
    env.seedStreams(
      streamOf('enrollment', {
        enrollmentKey: 'новое',
        enrollmentKeyChangedAt: T0 + MINUTE,
      }),
    );
    env.ctx.setNow(T0 + 5 * MINUTE);

    expect(expectOk(await ask())).toEqual({ attemptsLeft: 3 });
  });

  it('слово сменили до неудач — они считаются', async () => {
    env.attempts.seed(lockedAttempt(T0));
    env.seedStreams(
      streamOf('enrollment', {
        enrollmentKey: 'новое',
        enrollmentKeyChangedAt: T0 - MINUTE,
      }),
    );
    env.ctx.setNow(T0 + MINUTE);

    expect(expectOk(await ask())).toMatchObject({ attemptsLeft: 0 });
  });
});

describe('GetEnrollmentAttemptsUc — чья запись и какой поток', () => {
  it('отвечает про вызывающего: чужая блокировка не видна', async () => {
    env.attempts.seed(
      lockedAttempt(T0, { uuid: crypto.randomUUID(), userId: OTHER_ID }),
    );
    env.ctx.setNow(T0 + MINUTE);

    expect(expectOk(await ask(owner))).toEqual({ attemptsLeft: 3 });
    expect(expectOk(await ask(stranger))).toMatchObject({ attemptsLeft: 0 });
  });

  it('блокировка в другом потоке не видна', async () => {
    env.seedStreams(
      streamOf('enrollment', { uuid: OTHER_STREAM, enrollmentKey: 'секрет' }),
    );
    env.attempts.seed(lockedAttempt(T0, { streamId: OTHER_STREAM }));
    env.ctx.setNow(T0 + MINUTE);

    expect(expectOk(await ask(owner, STREAM))).toEqual({ attemptsLeft: 3 });
    expect(expectOk(await ask(owner, OTHER_STREAM))).toMatchObject({
      attemptsLeft: 0,
    });
  });

  it('потока нет — STREAM_NOT_FOUND { streamId }', async () => {
    const missing = '99999999-9999-4999-8999-999999999999';

    const error = expectErr(await ask(owner, missing), 'STREAM_NOT_FOUND');

    expect(error.kind).toBe('not_found');
    expect(error.payload).toEqual({ streamId: missing });
  });

  it('читает, а не пишет: ничего не записано и событий нет', async () => {
    env.attempts.seed(lockedAttempt(T0));

    expectOk(await ask());

    expect(env.attempts.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });
});
