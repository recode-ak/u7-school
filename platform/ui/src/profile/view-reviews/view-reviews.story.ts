import { StoryDef } from 'dmg-ui';
import { ProfileReviewsScreenDef } from '../shared/profile-reviews.screen';

/**
 * Вход в окно из карточки студента (`studentCard`, `viewStreamStudents`): UI-03
 * пускает переход в чужую сторис только на её `start`. Окно остаётся экраном
 * `viewProfile`: переходы внутри него идут по общей сторис.
 */
export const ViewReviewsStoryDef = StoryDef.define({
  name: 'viewReviews',
  label: 'Отзывы о человеке',
  description:
    'Человек читает отзывы о другом человеке за поток в роли студента или ментора, по одному.',
  hint: 'Что пишут о человеке в потоке',
  callers: ['user'],
  goal: 'чтобы прочитать отзывы о человеке за поток',
  start: ProfileReviewsScreenDef,
  screens: [ProfileReviewsScreenDef],
  outcomes: {},
});
