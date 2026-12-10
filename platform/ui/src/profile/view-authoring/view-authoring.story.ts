import { StoryDef } from 'dmg-ui';
import { ProfileAuthoringScreenDef } from '../shared/profile-authoring.screen';

/**
 * Вход в окно из карточки студента (`studentCard`, `viewStreamStudents`): UI-03
 * пускает переход в чужую сторис только на её `start`. Окно остаётся экраном
 * `viewProfile`: переходы внутри него идут по общей сторис.
 */
export const ViewAuthoringStoryDef = StoryDef.define({
  name: 'viewAuthoring',
  label: 'Авторство человека',
  description:
    'Человек смотрит, что написал другой человек: курсы и модули, по которым проходили потоки.',
  hint: 'Что написал человек',
  callers: ['user'],
  goal: 'чтобы увидеть, какие курсы и модули написал человек',
  start: ProfileAuthoringScreenDef,
  screens: [ProfileAuthoringScreenDef],
  outcomes: {},
});
