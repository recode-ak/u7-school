import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStudentProgressStoryDef } from '../../learning/view-student-progress/view-student-progress.story';
import { ViewStreamStoryDef } from '../view-stream/view-stream.story';
import { StreamStudentsScreenDef } from './stream-students.screen';

/**
 * Студенты потока: один экран-список. Строка ведёт к прогрессу студента
 * (`viewStudentProgress`), возврат — в карточку потока (`viewStream`): обе
 * связи — `leads`. Входы — действие «Студенты» карточки потока и `/link`.
 */
export const ViewStreamStudentsStoryDef = StoryDef.define({
  name: 'viewStreamStudents',
  label: 'Студенты потока',
  description:
    'Человек смотрит, кто учится в потоке и как продвигается: значок положения и процент у каждого, итоги потока, листание и выбывшие по запросу; открывает прогресс студента или возвращается к потоку.',
  hint: 'Узнай, как идёт учёба в потоке',
  callers: ['user'],
  goal: 'чтобы увидеть, как продвигается поток, и найти студента, которому нужно внимание',
  start: StreamStudentsScreenDef,
  screens: [StreamStudentsScreenDef],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [
    ViewStudentProgressStoryDef,
    ViewStreamStoryDef,
  ],
});
