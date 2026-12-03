import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Entity попыток ввода кодового слова — запись пары «человек + поток»:
 * единственное место структуры состояния. Записи без полей читаются: нет
 * `updatedAt` → `createdAt`, нет `version` → 0 (D-36).
 */
export const EnrollmentAttemptState = v.object({
  ...BaseEntityFields,
  userId: F.uuid('пользователя'),
  streamId: F.uuid('потока'),
  failures: F.int('неверных слов в серии'),
  lastFailureAt: v.optional(F.timestamp('последнего неверного слова')),
  lockedUntil: v.optional(F.timestamp('окончания блокировки записи')),
});

export type EnrollmentAttemptState = v.InferOutput<
  typeof EnrollmentAttemptState
>;
