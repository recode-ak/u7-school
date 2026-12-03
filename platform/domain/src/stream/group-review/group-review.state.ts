import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Entity круга пересмотра выпускников (В7): одна запись на школу, в ней
 * момент последнего вопроса организаторам. Записи без полей читаются: нет
 * `updatedAt` → `createdAt`, нет `version` → 0 (D-36).
 */
export const GroupReviewState = v.object({
  ...BaseEntityFields,
  requestedAt: v.optional(F.timestamp('последнего вопроса организаторам')),
});

export type GroupReviewState = v.InferOutput<typeof GroupReviewState>;
