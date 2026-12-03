import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import {
  EnrollmentAttemptAr,
  EnrollmentAttemptArDef,
} from './enrollment-attempt.ar';
import { ENROLLMENT_ATTEMPTS_LIMIT } from './enrollment-attempt.const';
import {
  ATTEMPT,
  MINUTE,
  pair,
  STREAM,
  stored,
  T0,
  USER,
  WINDOW,
} from './enrollment-attempt.fixture';
import type { EnrollmentAttemptState } from './enrollment-attempt.state';

// Агрегат попыток кодового слова (Р-7): запись пары «человек + поток». Серия
// неудач: неудача, после которой прошло ≥ окна без новой, серию не продолжает
// (П-2). Третья неудача серии — блокировка на окно; `at >= lockedUntil` —
// свободно. Неудачи раньше смены слова потока (`keyChangedAt`) не считаются
// (В10). Часы — параметр `at` (DOM-14). Решение «верно ли слово» — не здесь:
// это `StreamAr.acceptsEnrollmentKey`; агрегат получает вердикт и считает.
// `record(accepted, at, keyChangedAt?)` — единственная запись (Р-1): меняет
// запись при любом исходе (версия, `updatedAt`), чтобы параллельные попытки
// одной пары сталкивались на версии. Константы лимита — `enrollment-attempt.const`;
// их значения и экспорт в виде проверяют тесты потребителей.

const restore = (extra: Partial<EnrollmentAttemptState> = {}) =>
  EnrollmentAttemptAr.restore(stored(extra));

/** Запись с `failures` неудачами, последняя — `lastFailureAt`. */
const failed = (failures: number, lastFailureAt: number) =>
  restore({ failures, lastFailureAt });

/** Запись в блокировке: третья неудача в `lastFailureAt`, срок — окно. */
const locked = (lastFailureAt: number) =>
  restore({
    failures: ENROLLMENT_ATTEMPTS_LIMIT,
    lastFailureAt,
    lockedUntil: lastFailureAt + WINDOW,
  });

describe('EnrollmentAttemptAr.create', () => {
  it('пустая запись пары: неудач нет, createdAt = updatedAt = at, version 0', () => {
    const ar = expectOk(
      EnrollmentAttemptAr.create({ uuid: ATTEMPT, ...pair }, T0),
    );

    expect(ar.snapshot()).toEqual({
      uuid: ATTEMPT,
      userId: USER,
      streamId: STREAM,
      failures: 0,
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
    expect(ar.pullEvents()).toEqual([]);
  });

  // П-3: id пары выводит прикладной слой (`EnrollmentAttemptId`, тест —
  // `backend/stream/src/enrollment-attempt/enrollment-attempt-id.test.ts`);
  // домен только принимает его во входе.
  it('uuid берётся из входа, а не вычисляется из пары', () => {
    const first = expectOk(
      EnrollmentAttemptAr.create({ uuid: ATTEMPT, ...pair }, T0),
    );
    const other = expectOk(
      EnrollmentAttemptAr.create({ uuid: STREAM, ...pair }, T0 + MINUTE),
    );

    expect(first.uuid).toBe(ATTEMPT);
    expect(other.uuid).toBe(STREAM);
    expect(
      v.safeParse(EnrollmentAttemptArDef.state, first.snapshot()).success,
    ).toBe(true);
  });
});

describe('attemptsLeft и lockedUntil — вопросы на момент at', () => {
  it('неудач нет — три попытки, блокировки нет', () => {
    const ar = restore();

    expect(ar.attemptsLeft(T0)).toBe(3);
    expect(ar.lockedUntil(T0)).toBeUndefined();
  });

  it.each([
    [1, 2],
    [2, 1],
  ])('неудач в серии %d — осталось %d, блокировки нет', (failures, left) => {
    const ar = failed(failures, T0);

    expect(ar.attemptsLeft(T0 + MINUTE)).toBe(left);
    expect(ar.lockedUntil(T0 + MINUTE)).toBeUndefined();
  });

  it('блокировка: до lockedUntil попыток нет, срок — lastFailureAt + 15 минут', () => {
    const ar = locked(T0);

    expect(ar.attemptsLeft(T0 + WINDOW - 1)).toBe(0);
    expect(ar.lockedUntil(T0 + WINDOW - 1)).toBe(T0 + WINDOW);
  });

  it('в момент lockedUntil и позже — свободно, снова три попытки', () => {
    const ar = locked(T0);

    expect(ar.lockedUntil(T0 + WINDOW)).toBeUndefined();
    expect(ar.attemptsLeft(T0 + WINDOW)).toBe(3);
    expect(ar.lockedUntil(T0 + WINDOW + MINUTE)).toBeUndefined();
    expect(ar.attemptsLeft(T0 + WINDOW + MINUTE)).toBe(3);
  });

  it('серия гаснет: через 15 минут после последней неудачи счёт заново, за миллисекунду до — нет (П-2)', () => {
    const ar = failed(2, T0);

    expect(ar.attemptsLeft(T0 + WINDOW - 1)).toBe(1);
    expect(ar.attemptsLeft(T0 + WINDOW)).toBe(3);
  });
});

describe('вопросы со сменой слова (keyChangedAt, В10)', () => {
  it('неудачи раньше смены слова не считаются: три попытки', () => {
    const ar = failed(2, T0);

    expect(ar.attemptsLeft(T0 + 2 * MINUTE, T0 + MINUTE)).toBe(3);
  });

  it('смена слова в момент последней неудачи — неудачи ещё считаются (считаются только раньше смены)', () => {
    const ar = failed(2, T0);

    expect(ar.attemptsLeft(T0 + MINUTE, T0)).toBe(1);
  });

  it('смена слова раньше неудач их не обнуляет', () => {
    const ar = failed(2, T0);

    expect(ar.attemptsLeft(T0 + MINUTE, T0 - MINUTE)).toBe(1);
  });

  it('блокировка до смены слова снимается сменой: срок ещё не вышел, а lockedUntil пуст', () => {
    const ar = locked(T0);
    const inWindow = T0 + 5 * MINUTE;

    expect(ar.lockedUntil(inWindow, T0 + MINUTE)).toBeUndefined();
    expect(ar.attemptsLeft(inWindow, T0 + MINUTE)).toBe(3);
  });

  it('блокировка после смены слова остаётся', () => {
    const ar = locked(T0);

    expect(ar.lockedUntil(T0 + MINUTE, T0 - MINUTE)).toBe(T0 + WINDOW);
    expect(ar.attemptsLeft(T0 + MINUTE, T0 - MINUTE)).toBe(0);
  });
});

/** Неверное слово: ответ `record(false, …)`, ошибки `never` проверены `expectOk`. */
const fail = (ar: EnrollmentAttemptAr, at: number, keyChangedAt?: number) =>
  expectOk(ar.record(false, at, keyChangedAt));

describe('record(false) — неверное слово', () => {
  it('первое: осталось 2, блокировки нет; в записи счёт 1, момент неудачи, версия 1', () => {
    const ar = expectOk(
      EnrollmentAttemptAr.create({ uuid: ATTEMPT, ...pair }, T0),
    );

    const res = fail(ar, T0 + MINUTE);

    expect(res).toEqual({ outcome: 'failed', attemptsLeft: 2 });
    expect('lockedUntil' in res).toBe(false);
    expect(ar.snapshot()).toMatchObject({
      failures: 1,
      lastFailureAt: T0 + MINUTE,
      updatedAt: T0 + MINUTE,
      version: 1,
    });
    expect('lockedUntil' in ar.snapshot()).toBe(false);
  });

  it('вторая: осталась одна', () => {
    const ar = failed(1, T0);

    expect(fail(ar, T0 + MINUTE)).toEqual({
      outcome: 'failed',
      attemptsLeft: 1,
    });
    expect(ar.snapshot()).toMatchObject({
      failures: 2,
      lastFailureAt: T0 + MINUTE,
    });
  });

  it('третья серии: попыток нет, lockedUntil = at + 15 минут (и в ответе, и в записи)', () => {
    const ar = failed(2, T0);
    const at = T0 + 2 * MINUTE;

    const res = fail(ar, at);

    expect(res).toEqual({
      outcome: 'failed',
      attemptsLeft: 0,
      lockedUntil: at + WINDOW,
    });
    expect(ar.snapshot()).toMatchObject({
      failures: 3,
      lastFailureAt: at,
      lockedUntil: at + WINDOW,
    });
  });

  it('паузы короче окна серию не рвут: неудачи в 0, 10 и 20 минут — третья блокирует', () => {
    const ar = expectOk(
      EnrollmentAttemptAr.create({ uuid: ATTEMPT, ...pair }, T0),
    );

    fail(ar, T0);
    fail(ar, T0 + 10 * MINUTE);
    const third = fail(ar, T0 + 20 * MINUTE);

    expect(third).toEqual({
      outcome: 'failed',
      attemptsLeft: 0,
      lockedUntil: T0 + 20 * MINUTE + WINDOW,
    });
  });

  it('серия погасла (≥ 15 минут с последней неудачи): счёт заново, а не блокировка (П-2)', () => {
    const ar = failed(2, T0);

    const res = fail(ar, T0 + WINDOW);

    expect(res).toEqual({ outcome: 'failed', attemptsLeft: 2 });
    expect(ar.snapshot()).toMatchObject({
      failures: 1,
      lastFailureAt: T0 + WINDOW,
    });
    expect('lockedUntil' in ar.snapshot()).toBe(false);
  });

  it('за миллисекунду до конца окна серия ещё жива: третья неудача блокирует', () => {
    const ar = failed(2, T0);

    const res = fail(ar, T0 + WINDOW - 1);

    expect(res).toMatchObject({
      outcome: 'failed',
      attemptsLeft: 0,
      lockedUntil: T0 + WINDOW - 1 + WINDOW,
    });
  });

  it('после окончания блокировки новая неудача — первая серии, прежняя блокировка из записи убрана', () => {
    const ar = locked(T0);

    const res = fail(ar, T0 + WINDOW);

    expect(res).toEqual({ outcome: 'failed', attemptsLeft: 2 });
    expect(ar.snapshot()).toMatchObject({
      failures: 1,
      lastFailureAt: T0 + WINDOW,
    });
    expect('lockedUntil' in ar.snapshot()).toBe(false);
  });

  it('в блокировке: счёт и срок прежние, ответ с lockedUntil; запись всё же меняется (версия, updatedAt)', () => {
    const ar = locked(T0);
    const at = T0 + 5 * MINUTE;

    const res = fail(ar, at);

    expect(res).toEqual({
      outcome: 'failed',
      attemptsLeft: 0,
      lockedUntil: T0 + WINDOW,
    });
    expect(ar.snapshot()).toMatchObject({
      failures: ENROLLMENT_ATTEMPTS_LIMIT,
      lastFailureAt: T0,
      lockedUntil: T0 + WINDOW,
      updatedAt: at,
      version: 1,
    });
  });

  it('неудачи до смены слова не считаются: следующая — первая серии', () => {
    const ar = failed(2, T0);

    const res = fail(ar, T0 + 2 * MINUTE, T0 + MINUTE);

    expect(res).toEqual({ outcome: 'failed', attemptsLeft: 2 });
    expect(ar.snapshot()).toMatchObject({ failures: 1 });
  });

  it('блокировка до смены слова: неудача после смены — первая серии, блокировки нет', () => {
    const ar = locked(T0);

    const res = fail(ar, T0 + 5 * MINUTE, T0 + MINUTE);

    expect(res).toEqual({ outcome: 'failed', attemptsLeft: 2 });
    expect('lockedUntil' in ar.snapshot()).toBe(false);
  });
});

describe('record(true) — верное слово', () => {
  it('исход accepted; были неудачи — счёт 0, момента и блокировки нет, версия растёт', () => {
    const ar = failed(2, T0);

    expect(expectOk(ar.record(true, T0 + MINUTE))).toEqual({
      outcome: 'accepted',
    });
    expect(ar.snapshot()).toMatchObject({
      failures: 0,
      updatedAt: T0 + MINUTE,
      version: 1,
    });
    expect('lastFailureAt' in ar.snapshot()).toBe(false);
    expect('lockedUntil' in ar.snapshot()).toBe(false);
    expect(ar.attemptsLeft(T0 + MINUTE)).toBe(3);
  });

  it('пустая серия — запись всё равно меняется: версия растёт, updatedAt = at', () => {
    const ar = restore();

    expect(expectOk(ar.record(true, T0 + MINUTE))).toEqual({
      outcome: 'accepted',
    });
    expect(ar.snapshot()).toEqual(
      stored({ failures: 0, updatedAt: T0 + MINUTE, version: 1 }),
    );
  });

  it('блокировка, срок которой вышел (запись ещё не обнулена) — убирается из записи', () => {
    const ar = locked(T0);

    expectOk(ar.record(true, T0 + WINDOW));

    expect(ar.snapshot()).toMatchObject({ failures: 0 });
    expect('lockedUntil' in ar.snapshot()).toBe(false);
  });

  it('после верного слова новая неудача — первая серии', () => {
    const ar = failed(2, T0);
    expectOk(ar.record(true, T0 + MINUTE));

    expect(fail(ar, T0 + 2 * MINUTE)).toEqual({
      outcome: 'failed',
      attemptsLeft: 2,
    });
  });
});
