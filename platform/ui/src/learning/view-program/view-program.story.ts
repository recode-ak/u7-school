import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStoryDef } from '../../streams/view-stream/view-stream.story';
import { ProgramLessonScreenDef } from '../shared/program-lesson.screen';
import { ProgramProjectScreenDef } from '../shared/program-project.screen';
import { ProgramStepScreenDef } from '../shared/program-step.screen';
import { StreamProgramScreenDef } from '../shared/stream-program.screen';
// gen:imports

/**
 * Программа модуля потока: проекты, уроки и шаги — чтение. Студент живой
 * записи на текущем шаге входит в занятие — экран `studyStep` сторис `myStudy`
 * (переход экрана; экраны программы у сторис общие, UI-35). Вход — с карточки
 * потока (`viewStream`), возврат «⬅️ К потоку» — в неё же.
 */
export const ViewProgramStoryDef = StoryDef.define({
  name: 'viewProgram',
  label: 'Программа модуля',
  description:
    'Человек читает программу модуля потока по уровням: проекты, уроки, шаги. Ментор видит тела всех шагов, студент записи — статусы и тела доступных шагов, прочие читатели — только заголовки. Студент с живой записью на текущем шаге начинает или продолжает занятие — шаг отмечают уже в нём («Моя учёба»).',
  hint: 'Что учат в этом потоке: проекты, уроки и шаги модуля',
  callers: ['user'],
  goal: 'чтобы понять, что и в каком порядке изучается в потоке, и войти в занятие с нужного шага',
  start: StreamProgramScreenDef,
  screens: [
    StreamProgramScreenDef,
    ProgramProjectScreenDef,
    ProgramLessonScreenDef,
    ProgramStepScreenDef,
    // gen:screens
  ],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [ViewStreamStoryDef],
});
