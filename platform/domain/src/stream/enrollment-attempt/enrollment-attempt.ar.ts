import {
  Aggregate,
  AggregateDef,
  ok,
  type Result,
  type Timestamp,
} from 'dmg-core';
import { EnrollmentAttemptState } from './enrollment-attempt.state';
import {
  ENROLLMENT_ATTEMPTS_LIMIT,
  ENROLLMENT_LOCK_MS,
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

/** Пара, к которой относится запись: один человек на одном потоке. */
export type EnrollmentAttemptPair = {
  readonly userId: string;
  readonly streamId: string;
};

/** Вход создания записи: id задаёт вызывающий (одна пара — один id). */
export type CreateEnrollmentAttempt = EnrollmentAttemptPair & {
  readonly uuid: string;
};

/** Сколько попыток осталось и до какого времени запись закрыта. */
export type AttemptsLeft = {
  readonly attemptsLeft: number;
  readonly lockedUntil?: Timestamp;
};

/**
 * Агрегат попыток кодового слова (Р-7): счёт неудач пары «человек + поток» и
 * блокировка после третьей подряд. Верно ли слово — решает `StreamAr`
 * (`acceptsEnrollmentKey`), запись только считает.
 *
 * Серия гаснет за `ENROLLMENT_LOCK_MS` без новой неудачи (П-2); неудачи раньше
 * смены слова потока (`keyChangedAt`, В10) не считаются. Событий нет:
 * потребителя у счёта нет. Часы — параметр `at` (DOM-14).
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
   * Неудача: счёт серии растёт, третья подряд закрывает запись на окно
   * (`at + ENROLLMENT_LOCK_MS`). Остаток и срок — в ответе и в записи.
   * Неудача во время блокировки счёт не меняет: повтор уже закрытого слова
   * ничего не добавляет.
   */
  recordFailure(
    at: Timestamp,
    keyChangedAt?: Timestamp,
  ): Result<AttemptsLeft, never> {
    const locked = this.lockedUntil(at, keyChangedAt);
    if (locked !== undefined)
      return ok({ attemptsLeft: 0, lockedUntil: locked });
    const failures = this.countedFailures(at, keyChangedAt) + 1;
    const lockedUntil =
      failures >= ENROLLMENT_ATTEMPTS_LIMIT
        ? at + ENROLLMENT_LOCK_MS
        : undefined;
    return this.change(at, (draft) => {
      draft.failures = failures;
      draft.lastFailureAt = at;
      if (lockedUntil === undefined) delete draft.lockedUntil;
      else draft.lockedUntil = lockedUntil;
      const attemptsLeft = ENROLLMENT_ATTEMPTS_LIMIT - failures;
      return ok(
        lockedUntil === undefined
          ? { attemptsLeft }
          : { attemptsLeft, lockedUntil },
      );
    });
  }

  /**
   * Успешное слово обнуляет запись: счёт, момент неудачи и блокировка
   * убираются; `unchanged` — обнулять нечего, запись и версия прежние.
   */
  reset(at: Timestamp): Result<'reset' | 'unchanged', never> {
    const empty =
      this.state.failures === 0 &&
      this.state.lastFailureAt === undefined &&
      this.state.lockedUntil === undefined;
    if (empty) return ok('unchanged');
    return this.change(at, (draft) => {
      draft.failures = 0;
      delete draft.lastFailureAt;
      delete draft.lockedUntil;
      return ok('reset');
    });
  }

  // ── Служебное ──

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
