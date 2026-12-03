import type { Timestamp } from 'dmg-core';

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

/** Итог попытки: слово неверно (серия выросла) или принято (серия обнулена). */
export type EnrollmentAttemptOutcome =
  | ({ readonly outcome: 'failed' } & AttemptsLeft)
  | { readonly outcome: 'accepted' };
