import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Entity нумератора потоков школы (Ф7а, В1): одна запись на школу, в ней
 * последний номер, выданный системой. Записи без полей читаются: нет
 * `updatedAt` → `createdAt`, нет `version` → 0 (D-36); нет `lastNumber` —
 * система ещё не выдавала, счёт идёт от основания школы.
 */
export const StreamNumeratorState = v.object({
  ...BaseEntityFields,
  lastNumber: v.optional(F.int('последнего выданного номера потока')),
});

export type StreamNumeratorState = v.InferOutput<typeof StreamNumeratorState>;
