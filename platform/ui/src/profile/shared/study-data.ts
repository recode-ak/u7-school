import type {
  AbandonCause,
  StudyOutcome,
} from '@u7-scl/domain/stream/contract';
import * as v from 'valibot';

/** Строк потоков на карточке человека; остальные — числом «и ещё N». */
export const STUDY_ROWS_SHOWN = 3;

/** Статусы участника в потоке — значения домена. */
const STUDY_STATUSES = [
  'enrolled',
  'active',
  'abandoned',
  'advanced',
  'not_advanced',
  'unfinished',
] as const satisfies readonly StudyOutcome['status'][];

/** Причины ухода из потока — значения домена. */
const STUDY_CAUSES = [
  'voluntary',
  'by_mentor',
  'inactivity',
] as const satisfies readonly AbandonCause[];

/** Исход участия в потоке как есть: статус участника и причина ухода. */
export const StudyOutcomeVo = v.object({
  status: v.pipe(
    v.picklist(STUDY_STATUSES),
    v.description('Статус участника в потоке'),
  ),
  cause: v.pipe(
    v.optional(v.picklist(STUDY_CAUSES)),
    v.description('Причина ухода; нет — не ушёл или причина не записана'),
  ),
});

/** Исход участия в потоке. */
export type StudyOutcomeVo = v.InferOutput<typeof StudyOutcomeVo>;

/** Строка потока на карточке человека: название и исход участия. */
export const StudyRowVo = v.object({
  title: v.pipe(
    v.optional(v.string()),
    v.description('Название потока; поток не найден — нет'),
  ),
  ...StudyOutcomeVo.entries,
});

/** Строка потока на карточке человека. */
export type StudyRowVo = v.InferOutput<typeof StudyRowVo>;
