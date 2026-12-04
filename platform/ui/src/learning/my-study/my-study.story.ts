import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { BrowseStreamsStoryDef } from '../../streams/browse-streams/browse-streams.story';
import { ViewStreamStoryDef } from '../../streams/view-stream/view-stream.story';
import { ProgramLessonScreenDef } from '../shared/program-lesson.screen';
import { ProgramProjectScreenDef } from '../shared/program-project.screen';
import { ProgramStepScreenDef } from '../shared/program-step.screen';
import { StepDoneScreenDef } from '../shared/step-done.screen';
import { StreamProgramScreenDef } from '../shared/stream-program.screen';
import { StudyHubScreenDef } from './study-hub.screen';
import { StudyProgressScreenDef } from './study-progress.screen';
// gen:imports

/**
 * Учёба студента: хаб «Моя учёба» с записью, списком записей и «записей нет»,
 * и общая программа модуля — из хаба до шага одно нажатие, потому экраны
 * программы те же, что у `viewProgram` (UI-35). Вход — хаб; возврат
 * «↩️ Главное меню» — исход `mainMenu`; в каталог и к карточке потока —
 * связь `leads`.
 */
export const MyStudyStoryDef = StoryDef.define({
  name: 'myStudy',
  label: 'Моя учёба',
  description:
    'Человек открывает свою учёбу: поток, где учится, состояние записи и прогресс модуля, список прошлых записей или «вы не записаны». Отсюда — «Продолжить» на текущий шаг, программа модуля, карточка потока и каталог потоков.',
  hint: 'Открой свою учёбу',
  callers: ['user'],
  goal: 'чтобы увидеть свою запись, её состояние и продолжить учёбу с текущего шага',
  start: StudyHubScreenDef,
  screens: [
    StudyHubScreenDef,
    StreamProgramScreenDef,
    ProgramProjectScreenDef,
    ProgramLessonScreenDef,
    ProgramStepScreenDef,
    StepDoneScreenDef,
    StudyProgressScreenDef,
    // gen:screens
  ],
  outcomes: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек вернулся в главное меню из хаба учёбы.',
      exits: [
        StudyHubScreenDef.exits.mainMenu,
        StudyProgressScreenDef.exits.mainMenu,
      ],
    },
  },
  leads: (): readonly AnyStoryDef[] => [
    ViewStreamStoryDef,
    BrowseStreamsStoryDef,
  ],
});
