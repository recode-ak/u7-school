import type { ErrorOf, Timestamp } from 'dmg-core';
import type { StudentAr } from './student/student.ar';
import type { StudentErrors } from './student/student.errors';
import type { ClosedElsewhere } from './student/student.types';

/** Отказ `StudentAr.startSession`. */
export type SessionSwitchStartError =
  | ErrorOf<typeof StudentErrors.STUDY_CLOSED>
  | ErrorOf<typeof StudentErrors.STREAM_NOT_STARTED>;

/** Отказ `StudentAr.returnSession`. */
export type SessionSwitchReturnError =
  | ErrorOf<typeof StudentErrors.STUDY_CLOSED>
  | ErrorOf<typeof StudentErrors.NOTHING_TO_RETURN>
  | ErrorOf<typeof StudentErrors.RETURN_EXPIRED>
  | ErrorOf<typeof StudentErrors.SESSION_SUPERSEDED>;

/** Результат: ответ UC и записи, которые изменились кроме целевой. */
export type SessionSwitchResult<A> = {
  readonly answer: A & { readonly closedElsewhere?: ClosedElsewhere };
  readonly changed: readonly StudentAr[];
};
