import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ReadScopeReviewsStoryDef } from '../../peer-review/read-scope-reviews/read-scope-reviews.story';
import { ProgramLessonScreenDef } from './program-lesson.screen';
import { ProgramProjectScreenDef } from './program-project.screen';
import { ProgramStepScreenDef } from './program-step.screen';
import { StreamCardScreenDef } from './stream-card.screen';
import { StreamDetailsScreenDef } from './stream-details.screen';
import { StreamProgramScreenDef } from './stream-program.screen';

/**
 * Карточка потока, его детали и программа модуля. Выходы «Студенты»,
 * «Записаться», «Мои потоки» и «Главное меню» принимает мост старого
 * механизма — исходы объявлены здесь. Отзывы потока — переход на
 * `readScopeReviews`, поэтому связь `leads`.
 */
export const ViewStreamStoryDef = StoryDef.define({
  name: 'viewStream',
  label: 'Поток',
  description:
    'Человек смотрит поток: описание, ментора, старт, студентов, отзывы и программу модуля; записывается, читает уроки и шаги программы, а ментор запускает поток, завершает его и отправляет в архив.',
  hint: 'Узнай о потоке всё и запишись на него',
  callers: ['user'],
  goal: 'чтобы решить, идти ли на поток, или управлять своим потоком',
  start: StreamCardScreenDef,
  screens: [
    StreamCardScreenDef,
    StreamDetailsScreenDef,
    StreamProgramScreenDef,
    ProgramProjectScreenDef,
    ProgramLessonScreenDef,
    ProgramStepScreenDef,
  ],
  outcomes: {
    students: {
      label: 'К студентам',
      description: 'Человек пошёл смотреть публичный список студентов потока.',
      exits: [StreamCardScreenDef.exits.students],
    },
    enroll: {
      label: 'К записи',
      description: 'Человек пошёл записываться на поток.',
      exits: [StreamCardScreenDef.exits.enroll],
    },
    myStreams: {
      label: 'К моим потокам',
      description: 'Ментор пошёл к списку своих потоков.',
      exits: [StreamCardScreenDef.exits.myStreams],
    },
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню из карточки потока.',
      exits: [StreamCardScreenDef.exits.mainMenu],
    },
  },
  leads: (): readonly AnyStoryDef[] => [ReadScopeReviewsStoryDef],
});
