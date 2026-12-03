import type { EnrollmentAttemptState } from '@u7-scl/domain/stream';
import { EnrollmentAttemptRepoFake } from '../../enrollment-attempt/enrollment-attempt.repo.fake';
import { makeEnv, STREAM, T0, USER } from './student-uc.fixture';

/**
 * Данные тестов попыток кодового слова (Р-7): стенд студента с фейком репозитория
 * попыток и записи попыток пары `USER` + `STREAM`. Отдельно от `student-uc.fixture`,
 * чтобы UC, которым попытки не нужны, не зависели от фейка.
 */
export const MINUTE = 60 * 1000;
/** Окно блокировки и затухания серии неверных слов (`ENROLLMENT_LOCK_MS`), мс. */
export const LOCK_WINDOW = 15 * MINUTE;
export const ATTEMPT = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

/** Запись попыток пары `USER` + `STREAM`: без неудач, `T0`; `extra` — счёт и моменты. */
export const attemptState = (
  extra: Partial<EnrollmentAttemptState> = {},
): EnrollmentAttemptState => ({
  uuid: ATTEMPT,
  userId: USER,
  streamId: STREAM,
  failures: 0,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

/** Блокировка: третья неудача в `lastFailureAt`, срок — окно (`lockedUntil`). */
export const lockedAttempt = (
  lastFailureAt: number,
  extra: Partial<EnrollmentAttemptState> = {},
): EnrollmentAttemptState =>
  attemptState({
    failures: 3,
    lastFailureAt,
    lockedUntil: lastFailureAt + LOCK_WINDOW,
    ...extra,
  });

/**
 * Стенд `makeEnv` с настоящим фейком попыток: запись пары ищет фейк сам
 * (`findByPair`), `env.attempts.seed(...)` кладёт её заранее, `env.attempts.saved` —
 * что записал UC. Стенд меняется на месте: `env.prerequisite` остаётся общим
 * с заглушкой курса.
 */
export function makeAttemptEnv(at = T0) {
  const env = makeEnv(at);
  const attempts = new EnrollmentAttemptRepoFake();
  return Object.assign(env, { attempts, deps: { ...env.deps, attempts } });
}
