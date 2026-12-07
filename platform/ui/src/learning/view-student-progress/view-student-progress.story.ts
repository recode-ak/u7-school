import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { SetStudentOutcomeStoryDef } from '../../mentoring/set-student-outcome/set-student-outcome.story';
import { ViewStudentHistoryStoryDef } from '../../mentoring/view-student-history/view-student-history.story';
import { ViewStreamStoryDef } from '../../streams/view-stream/view-stream.story';
import { StudyProgressScreenDef } from '../shared/study-progress.screen';
// gen:imports

/**
 * Общий экран прогресса студента: его видит студент записи, ментор потока и
 * любой другой человек — состав кнопок зависит от аудитории (экран
 * `studyProgress`). Вход — запись студента по адресу `{ studentId }`; в
 * карточку потока, к итогу студента и к истории шагов ведут связи `leads`.
 */
export const ViewStudentProgressStoryDef = StoryDef.define({
  name: 'viewStudentProgress',
  label: 'Прогресс студента',
  description:
    'Человек смотрит, как идёт учёба студента: шаги и проекты модуля, текущий этап, темп, состояние записи, отставание и последнее занятие. Ментор потока отсюда ставит итог, историю шагов открывает любой, студент возвращается в свою учёбу, остальные идут в карточку потока.',
  hint: 'Как идёт учёба студента',
  callers: ['user'],
  goal: 'чтобы увидеть, как продвигается студент, и решить, что делать дальше',
  start: StudyProgressScreenDef,
  screens: [
    StudyProgressScreenDef,
    // gen:screens
  ],
  outcomes: {
    mainMenu: {
      label: 'В главное меню',
      description: 'Человек открывает главное меню с экрана прогресса.',
      exits: [StudyProgressScreenDef.exits.mainMenu],
      after: 'home',
    },
  },
  leads: (): readonly AnyStoryDef[] => [
    ViewStreamStoryDef,
    SetStudentOutcomeStoryDef,
    ViewStudentHistoryStoryDef,
  ],
});
