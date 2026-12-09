import {
  GetReviewOccasionsUcDef,
  GetUserReviewStatsUcDef,
  ListMyReviewsUcDef,
  ListReviewsAboutUcDef,
} from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { F } from 'dmg-core';
import { type AnyScreenDef, ScreenDef } from 'dmg-ui';
import * as v from 'valibot';
import { ReviewCard } from '../../peer-review/shared/review-card';

const MARINA = 'c0a1b2c3-1111-4a5b-8c6d-7e8f90a1b301';

/** Старт потока примеров: 01.09.2026. */
const STARTED = Date.UTC(2026, 8, 1, 4, 0);
/** Итог автора примеров: 18.09.2026. */
const SETTLED = Date.UTC(2026, 8, 18, 12, 0);
/** Время отзыва примеров: 20.09.2026 10:00 UTC. */
const AT = Date.UTC(2026, 8, 20, 10, 0);

/** Карточка примеров: отзыв студента о менторе — Марине. */
const CARD = {
  occasion: {
    context: 'stream_fate',
    stream: 'JS Core — Поток 1',
    mentor: 'Марина Иванова',
    studiedFrom: STARTED,
    settledAt: SETTLED,
  },
  writtenAt: AT,
  author: { name: 'Иван Студент', role: 'student', status: 'completed_passed' },
  recipient: { name: 'Марина Иванова', role: 'mentor' },
  text: 'Объясняет понятно, всегда на связи.',
} as const;

/**
 * Одна карточка отзыва на странице (общая `ReviewCard` модуля `peer-review`);
 * автор отзыва виден. Возврат — автокнопка «Назад» беседы.
 */
export const ProfileReviewsScreenDef = ScreenDef.define({
  name: 'profileReviews',
  label: '📥 Отзывы',
  description:
    'Отзывы о человеке по одному, новые сверху: свои (адрес без userId или со своим) — `listMyReviews`, чужие — `listReviewsAbout`. Шапка: сколько отзывов и из скольких потоков; повод, поток, ментор и имена — для показанной карточки. Читаются обязательно список, повод и имена; число потоков (`getUserReviewStats`) и поток (`getStream`) декоративны — без них шапка и карточка короче.',
  hint: 'Что пишут о человеке студенты и менторы',
  params: v.strictObject({
    userId: v.optional(
      F.uuid('человека, чьи отзывы показаны; нет — свои отзывы'),
    ),
    page: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(0),
      v.description('Номер карточки отзыва, с нуля'),
    ),
  }),
  reads: [
    ListMyReviewsUcDef,
    ListReviewsAboutUcDef,
    GetUserReviewStatsUcDef,
    GetReviewOccasionsUcDef,
    GetStreamUcDef,
    GetUsersByIdsUcDef,
  ],
  data: v.object({
    owner: v.pipe(
      v.boolean(),
      v.description('Отзывы свои: смотрит сам человек'),
    ),
    review: v.optional(ReviewCard),
    index: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(0),
      v.description('Фактический номер показанной карточки, с нуля'),
    ),
    total: v.pipe(
      v.number(),
      v.integer(),
      v.minValue(0),
      v.description('Число отзывов о человеке'),
    ),
    streams: v.pipe(
      v.optional(F.int('Потоков с отзывами')),
      v.description('Из скольких потоков отзывы; чтение не удалось — нет'),
    ),
  }),
  actions: {
    prev: {
      label: '◀️ Пред.',
      description: 'Предыдущий отзыв того же человека.',
      hint: 'Вернуться к более новому отзыву',
      to: (): readonly AnyScreenDef[] => [ProfileReviewsScreenDef],
    },
    next: {
      label: 'След. ▶️',
      description: 'Следующий отзыв того же человека.',
      hint: 'Показать более ранний отзыв',
      to: (): readonly AnyScreenDef[] => [ProfileReviewsScreenDef],
    },
  },
  examples: {
    ownSingle: {
      label: 'Свой единственный',
      description: 'Один отзыв о тебе: без индикатора и листания.',
      params: { page: 0 },
      data: { owner: true, review: CARD, index: 0, total: 1, streams: 1 },
    },
    otherMiddle: {
      label: 'Чужие, вторая из трёх',
      description: 'Средняя карточка: листание в обе стороны, число потоков.',
      params: { userId: MARINA, page: 1 },
      data: {
        owner: false,
        review: {
          ...CARD,
          author: { ...CARD.author, status: 'completed_not_passed' },
          writtenAt: AT + 86_400_000,
          text: 'Сложно, но полезно.',
        },
        index: 1,
        total: 3,
        streams: 2,
      },
    },
    ownEmpty: {
      label: 'Свои, отзывов нет',
      description: 'О тебе ещё не писали.',
      params: { page: 0 },
      data: { owner: true, index: 0, total: 0 },
    },
    otherEmpty: {
      label: 'Чужие, отзывов нет',
      description: 'Об этом человеке ещё не писали; нейтральная фраза.',
      params: { userId: MARINA, page: 0 },
      data: { owner: false, index: 0, total: 0 },
    },
  },
});
