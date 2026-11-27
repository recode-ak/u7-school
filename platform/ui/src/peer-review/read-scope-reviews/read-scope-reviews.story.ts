import { StoryDef } from 'dmg-ui';
import { ScopeReviewsScreenDef } from './scope-reviews.screen';

/**
 * Прочитать отзывы потока: один экран, исход — возврат в карточку потока,
 * которую принимает мост старого механизма. Входы — ссылка уведомления и
 * код адреса.
 */
export const ReadScopeReviewsStoryDef = StoryDef.define({
  name: 'readScopeReviews',
  label: 'Отзывы потока',
  description:
    'Человек читает отзывы участников потока по одному — повод, кто кому и текст — и возвращается к потоку.',
  hint: 'Узнай, что участники потока пишут друг о друге',
  callers: ['user'],
  goal: 'чтобы увидеть, как участники потока оценивают учёбу и друг друга',
  start: ScopeReviewsScreenDef,
  screens: [ScopeReviewsScreenDef],
  outcomes: {
    toStream: {
      label: 'К потоку',
      description: 'Человек вернулся в карточку потока.',
      exits: [ScopeReviewsScreenDef.exits.toStream],
    },
  },
});
