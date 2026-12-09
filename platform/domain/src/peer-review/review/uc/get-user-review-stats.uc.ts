import { allowAll, F, type OutputOf, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { ReviewArDef } from '../review.ar';
import { UserReviewStatsSchema } from '../review.types';

/**
 * Счётчики отзывов о человеке для профиля. `userId` — выбор читателя, а не
 * субъект: отзывы видит любой пользователь (решение 6 spec трека
 * `my-profile`), поэтому `allowAll`. Неизвестный человек и человек без
 * отзывов отвечают одинаково — нулями. Сборка — `ReviewsAboutDqs`.
 */
export const GetUserReviewStatsUcDef = UseCaseDef.define({
  name: 'getUserReviewStats',
  label: 'Счётчики отзывов о человеке',
  description:
    'Сколько отзывов получил человек и из скольких потоков (различные потоки, а не кампании).',
  type: 'query',
  aggregate: ReviewArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  input: v.object({
    userId: F.uuid('человека, чьи отзывы нужны'),
  }),
  output: UserReviewStatsSchema,
  errors: [],
});

/** Счётчики отзывов о человеке — для UI и внешних модулей. */
export type UserReviewStatsView = OutputOf<typeof GetUserReviewStatsUcDef>;
