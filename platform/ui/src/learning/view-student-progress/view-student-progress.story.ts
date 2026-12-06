import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStreamStoryDef } from '../../streams/view-stream/view-stream.story';
import { StudyProgressScreenDef } from '../shared/study-progress.screen';
// gen:imports

/**
 * Общий экран прогресса студента: его видит студент записи, ментор потока и
 * любой другой человек — состав кнопок зависит от аудитории (экран
 * `studyProgress`). Вход — запись студента по адресу `{ studentId }`; в
 * карточку потока ведёт связь `leads`. «Итог» и «История шагов» ментора
 * пока выходы в старый монитор.
 */
export const ViewStudentProgressStoryDef = StoryDef.define({
  name: 'viewStudentProgress',
  label: 'Прогресс студента',
  description:
    'Человек смотрит, как идёт учёба студента: шаги и проекты модуля, текущий этап, темп, состояние записи, отставание и последнее занятие. Ментор потока отсюда ставит итог и открывает историю шагов, студент возвращается в свою учёбу, остальные идут в карточку потока.',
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
      description: 'Человек вернулся в главное меню с экрана прогресса.',
      exits: [StudyProgressScreenDef.exits.mainMenu],
    },
    result: {
      label: 'К итогу',
      description: 'Ментор пошёл ставить итог студенту.',
      exits: [StudyProgressScreenDef.exits.result],
    },
    history: {
      label: 'К истории шагов',
      description: 'Ментор пошёл смотреть историю шагов студента.',
      exits: [StudyProgressScreenDef.exits.history],
    },
  },
  leads: (): readonly AnyStoryDef[] => [ViewStreamStoryDef],
});
