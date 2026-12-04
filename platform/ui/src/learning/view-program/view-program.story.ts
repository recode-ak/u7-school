import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStoryDef } from '../../streams/view-stream/view-stream.story';
import { ProgramLessonScreenDef } from '../shared/program-lesson.screen';
import { ProgramProjectScreenDef } from '../shared/program-project.screen';
import { ProgramStepScreenDef } from '../shared/program-step.screen';
import { StepDoneScreenDef } from '../shared/step-done.screen';
import { StreamProgramScreenDef } from '../shared/stream-program.screen';
// gen:imports

/**
 * Программа модуля потока: проекты, уроки и шаги, а у студента — ещё
 * прохождение: «Выполнено» на текущем шаге и итог завершения урока, проекта
 * или программы. Вход — с карточки потока (`viewStream`), возврат
 * «⬅️ К потоку» — в неё же; потому связь `leads`.
 */
export const ViewProgramStoryDef = StoryDef.define({
  name: 'viewProgram',
  label: 'Программа модуля',
  description:
    'Человек читает программу модуля потока по уровням: проекты, уроки, шаги. Ментор видит тела всех шагов, студент записи — статусы и тела доступных шагов, прочие читатели — только заголовки. Студент с живой записью отмечает текущий шаг («✅ Выполнено») и видит итог завершения урока, проекта или программы.',
  hint: 'Что учат в этом потоке: проекты, уроки и шаги модуля',
  callers: ['user'],
  goal: 'чтобы понять, что и в каком порядке изучается в потоке, и пройти шаги',
  start: StreamProgramScreenDef,
  screens: [
    StreamProgramScreenDef,
    ProgramProjectScreenDef,
    ProgramLessonScreenDef,
    ProgramStepScreenDef,
    StepDoneScreenDef,
    // gen:screens
  ],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [ViewStreamStoryDef],
});
