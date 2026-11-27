import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStoryDef } from '../../streams/view-stream/view-stream.story';
import { ScopeReviewsScreenDef } from './scope-reviews.screen';

/**
 * Прочитать отзывы потока: один экран, возврат в карточку потока —
 * структурный переход, поэтому связь `leads` на `viewStream`. Входы — ссылка
 * уведомления и код адреса.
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
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [ViewStreamStoryDef],
});
