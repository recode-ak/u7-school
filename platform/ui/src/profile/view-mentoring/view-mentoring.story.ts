import { StoryDef } from 'dmg-ui';
import { ProfileMentoringScreenDef } from '../shared/profile-mentoring.screen';

/**
 * Вход в окно из карточки студента (`studentCard`, `viewStreamStudents`): UI-03
 * пускает переход в чужую сторис только на её `start`. Окно остаётся экраном
 * `viewProfile`: переходы внутри него идут по общей сторис.
 */
export const ViewMentoringStoryDef = StoryDef.define({
  name: 'viewMentoring',
  label: 'Менторство человека',
  description:
    'Человек смотрит, какие потоки вёл другой человек: по карточке на поток — даты, студенты и разбивка, отзывы о менторе, переход к потоку и его студентам.',
  hint: 'Какие потоки вёл человек',
  callers: ['user'],
  goal: 'чтобы увидеть, как человек вёл потоки',
  start: ProfileMentoringScreenDef,
  screens: [ProfileMentoringScreenDef],
  outcomes: {},
});
