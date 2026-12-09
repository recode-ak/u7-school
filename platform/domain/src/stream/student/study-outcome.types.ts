import { F } from 'dmg-core';
import * as v from 'valibot';
import { AbandonDetailsVo, MEMBER_STATUSES } from './student.state';

/**
 * Исход участия «как есть»: статус участника и причина ухода — только у
 * ушедшего с записанной причиной. Словарь причины — из `AbandonDetailsVo`,
 * не копия. Отдельный файл: `student.state.ts` импортирует `student.types.ts`.
 */
export const StudyOutcomeVo = v.pipe(
  v.object({
    status: F.picklist(
      MEMBER_STATUSES,
      'Статус участника: зачислен, учится, ушёл, пройден; пройден, но не освоен; не пройден',
    ),
    cause: v.pipe(
      v.optional(AbandonDetailsVo.entries.cause),
      v.description(
        'Причина ухода: сам, снят ментором, снят за бездействие; нет — не ушёл или причина не записана',
      ),
    ),
  }),
  v.description('Исход участия в потоке как есть'),
);
export type StudyOutcome = v.InferOutput<typeof StudyOutcomeVo>;

/** Причина ухода участника. */
export type AbandonCause = NonNullable<StudyOutcome['cause']>;
