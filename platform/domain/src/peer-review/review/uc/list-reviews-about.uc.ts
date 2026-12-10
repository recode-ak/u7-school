import { allowAll, F, type OutputOf, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { ReviewArDef } from '../review.ar';
import { ReviewRoleSchema } from '../review.state';
import { ReviewSnapshotSchema } from '../review.types';

/**
 * Отзывы о человеке по всем потокам, новые наверху (`createdAt` ↓, затем
 * `uuid` ↓). `userId` — выбор читателя, а не субъект: тексты отзывов видит
 * любой пользователь (решение 6 spec трека `my-profile`), поэтому `allowAll`.
 * Фильтры `scopeId` и `role` — по «и», без них — все отзывы. Неизвестный человек и человек без отзывов отвечают одинаково — пустым
 * списком. Сборка — `ReviewsAboutDqs`.
 */
export const ListReviewsAboutUcDef = UseCaseDef.define({
  name: 'listReviewsAbout',
  label: 'Отзывы о человеке',
  description: 'Плоский список отзывов, адресованных указанному человеку.',
  type: 'query',
  aggregate: ReviewArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  input: v.object({
    userId: F.uuid('человека, чьи отзывы нужны'),
    scopeId: v.optional(F.uuid('потока, которым ограничить отзывы')),
    role: v.pipe(
      v.optional(ReviewRoleSchema),
      v.description(
        'Роль адресата: студенту адресованы отзывы студентов и ментора, ментору — студентов',
      ),
    ),
  }),
  output: v.object({
    reviews: v.pipe(
      v.array(ReviewSnapshotSchema),
      v.description('Новые наверху'),
    ),
  }),
  errors: [],
});

/** Отзывы о человеке — для UI и внешних модулей. */
export type ReviewsAboutProjection = OutputOf<typeof ListReviewsAboutUcDef>;
