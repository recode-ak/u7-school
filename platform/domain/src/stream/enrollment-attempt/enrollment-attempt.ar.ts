import {
  Aggregate,
  AggregateDef,
  ok,
  type Result,
  type Timestamp,
} from 'dmg-core';
import {
  ENROLLMENT_ATTEMPTS_LIMIT,
  ENROLLMENT_LOCK_MS,
} from './enrollment-attempt.const';
import { EnrollmentAttemptState } from './enrollment-attempt.state';
import type {
  CreateEnrollmentAttempt,
  EnrollmentAttemptOutcome,
  EnrollmentAttemptPair,
} from './enrollment-attempt.types';

export const EnrollmentAttemptArDef = AggregateDef.define({
  name: 'enrollment-attempt',
  label: 'Попытки ввода кодового слова',
  description:
    'Счёт неверных кодовых слов одной пары «человек + поток» и блокировка записи после исчерпания попыток.',
  state: EnrollmentAttemptState,
  events: {},
  errors: {},
});

/**
 * Агрегат попыток пары «человек + поток» (Р-7): считает серию неверных слов.
 * Верно ли слово, решает `StreamAr.acceptsEnrollmentKey`, запись только считает.
 * Серия гаснет за `ENROLLMENT_LOCK_MS` без новой неудачи (П-2); неудачи до
 * смены слова потока не в счёт (В10). Часы — параметр `at` (DOM-14).
 *
 * @see enrollment-attempt.ar.test.ts — серия, блокировка, смена слова
 */
export class EnrollmentAttemptAr extends Aggregate<
  typeof EnrollmentAttemptArDef
> {
  private constructor(state: EnrollmentAttemptState) {
    super(EnrollmentAttemptArDef, state);
  }

  /**
   * Новая запись пары: неудач нет, `createdAt = updatedAt = at`, версия 0.
   * `uuid` — из входа: id пары выводит прикладной слой (П-3), домен его не
   * вычисляет — одно и то же id на одну пару даёт конфликт версии при гонке.
   */
  static create(
    { uuid, userId, streamId }: CreateEnrollmentAttempt,
    at: Timestamp,
  ): Result<EnrollmentAttemptAr, never> {
    const state: EnrollmentAttemptState = {
      ...EnrollmentAttemptAr.newState(uuid, at),
      userId,
      streamId,
      failures: 0,
    };
    return ok(new EnrollmentAttemptAr(state));
  }

  /** Восстановление из хранилища — запись разобрана `EnrollmentAttemptArDef.state`. */
  static restore(snapshot: EnrollmentAttemptState): EnrollmentAttemptAr {
    return new EnrollmentAttemptAr(snapshot);
  }

  // ── Вопросы ──

  /** Относится ли запись к паре «человек + поток». */
  belongsTo({ userId, streamId }: EnrollmentAttemptPair): boolean {
    return this.state.userId === userId && this.state.streamId === streamId;
  }

  /** Сколько попыток осталось на момент `at`; блокировка — 0. */
  attemptsLeft(at: Timestamp, keyChangedAt?: Timestamp): number {
    if (this.lockedUntil(at, keyChangedAt) !== undefined) return 0;
    return ENROLLMENT_ATTEMPTS_LIMIT - this.countedFailures(at, keyChangedAt);
  }

  /**
   * До какого времени запись закрыта на момент `at`; `undefined` — свободна.
   * Смена слова потока после неудач снимает блокировку: они не в счёт.
   */
  lockedUntil(at: Timestamp, keyChangedAt?: Timestamp): Timestamp | undefined {
    const until = this.state.lockedUntil;
    if (until === undefined || at >= until) return undefined;
    // Блокировка без неудач в счёте — от прежнего слова (В10)
    if (this.countedFailures(at, keyChangedAt) === 0) return undefined;
    return until;
  }

  // ── Запись ──

  /**
   * Исход попытки — единственная запись агрегата (Р-1): неверное слово
   * считает серию, верное её обнуляет. Запись меняется при любом исходе
   * (версия, `updatedAt`), поэтому параллельные попытки одной пары
   * сталкиваются на версии, а не проверяют слова каждая отдельно.
   */
  record(
    accepted: boolean,
    at: Timestamp,
    keyChangedAt?: Timestamp,
  ): Result<EnrollmentAttemptOutcome, never> {
    return accepted
      ? this.resetSeries(at)
      : this.countFailure(at, keyChangedAt);
  }

  // ── Служебное ──

  /**
   * Неудача: счёт серии растёт, третья подряд закрывает запись на окно
   * (`at + ENROLLMENT_LOCK_MS`); остаток и срок — в ответе и в записи.
   * Неудача во время блокировки счёт и срок не меняет — ответ повторяет
   * прежние, запись всё равно отмечается.
   */
  private countFailure(
    at: Timestamp,
    keyChangedAt?: Timestamp,
  ): Result<EnrollmentAttemptOutcome, never> {
    const locked = this.lockedUntil(at, keyChangedAt);
    return this.change(at, (draft): Result<EnrollmentAttemptOutcome, never> => {
      if (locked !== undefined) {
        return ok({ outcome: 'failed', attemptsLeft: 0, lockedUntil: locked });
      }
      const failures = this.countedFailures(at, keyChangedAt) + 1;
      draft.failures = failures;
      draft.lastFailureAt = at;
      const lockedUntil =
        failures >= ENROLLMENT_ATTEMPTS_LIMIT
          ? at + ENROLLMENT_LOCK_MS
          : undefined;
      if (lockedUntil === undefined) delete draft.lockedUntil;
      else draft.lockedUntil = lockedUntil;
      const attemptsLeft = ENROLLMENT_ATTEMPTS_LIMIT - failures;
      return ok(
        lockedUntil === undefined
          ? { outcome: 'failed', attemptsLeft }
          : { outcome: 'failed', attemptsLeft, lockedUntil },
      );
    });
  }

  /** Верное слово обнуляет серию: счёт, момент неудачи и блокировка убираются. */
  private resetSeries(at: Timestamp): Result<EnrollmentAttemptOutcome, never> {
    return this.change(at, (draft): Result<EnrollmentAttemptOutcome, never> => {
      draft.failures = 0;
      delete draft.lastFailureAt;
      delete draft.lockedUntil;
      return ok({ outcome: 'accepted' });
    });
  }

  /**
   * Неудачи, которые ещё считаются на момент `at`: серия, погасшая за окно
   * без новой неудачи (П-2), и неудачи до смены слова (В10) не в счёт.
   */
  private countedFailures(at: Timestamp, keyChangedAt?: Timestamp): number {
    const last = this.state.lastFailureAt;
    if (this.state.failures === 0 || last === undefined) return 0;
    if (keyChangedAt !== undefined && last < keyChangedAt) return 0;
    if (at - last >= ENROLLMENT_LOCK_MS) return 0;
    return this.state.failures;
  }
}
