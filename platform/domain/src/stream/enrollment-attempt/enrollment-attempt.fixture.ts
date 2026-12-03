import { STREAM } from '../stream/stream.fixture';
import { OTHER_USER, USER } from '../student/student.fixture';
import type { EnrollmentAttemptState } from './enrollment-attempt.state';

/** Общие идентификаторы и состояния записи попыток для тестов домена. */
export { STREAM } from '../stream/stream.fixture';
export { OTHER_USER, USER } from '../student/student.fixture';

export const ATTEMPT = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
export const MINUTE = 60_000;
/** Окно блокировки и затухания серии, мс (`ENROLLMENT_LOCK_MS`). */
export const WINDOW = 15 * MINUTE;
export const T0 = Date.UTC(2026, 5, 1, 10);

/** Запись попыток пары `USER` + `STREAM` в хранилище: без неудач, `T0`. */
export const stored = (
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

/** Пара `USER` + `STREAM` и вход создания записи. */
export const pair = { userId: USER, streamId: STREAM };
export const otherPair = { userId: OTHER_USER, streamId: STREAM };
