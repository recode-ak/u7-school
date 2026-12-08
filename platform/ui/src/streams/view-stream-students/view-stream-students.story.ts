import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStudentProgressStoryDef } from '../../learning/view-student-progress/view-student-progress.story';
import { SetStudentOutcomeStoryDef } from '../../mentoring/set-student-outcome/set-student-outcome.story';
import { ViewStudentHistoryStoryDef } from '../../mentoring/view-student-history/view-student-history.story';
import { DecideEnrollmentRequestStoryDef } from '../decide-enrollment-request/decide-enrollment-request.story';
import { ViewStreamStoryDef } from '../view-stream/view-stream.story';
import { StreamCompareScreenDef } from './stream-compare.screen';
import { StreamStudentsScreenDef } from './stream-students.screen';

/**
 * Студенты потока: карточка одного студента с листанием и таблица сравнения.
 * Карточка ведёт к прогрессу (`viewStudentProgress`), итогу
 * (`setStudentOutcome`), истории шагов (`viewStudentHistory`) и потоку
 * (`viewStream`); заявки в идущий поток — к решению (`decideEnrollmentRequest`): все связи — `leads`; сравнение — второй экран той же
 * сторис. Входы — действие «Студенты» карточки потока и `/link`.
 */
export const ViewStreamStudentsStoryDef = StoryDef.define({
  name: 'viewStreamStudents',
  label: 'Студенты потока',
  description:
    'Человек смотрит, кто учится в потоке и как продвигается: карточка студента с листанием и итогами потока, таблица сравнения с сортировками; открывает прогресс, итог и историю шагов студента или возвращается к потоку.',
  hint: 'Узнай, как идёт учёба в потоке',
  callers: ['user'],
  goal: 'чтобы увидеть, как продвигается поток, и найти студента, которому нужно внимание',
  start: StreamStudentsScreenDef,
  screens: [StreamStudentsScreenDef, StreamCompareScreenDef],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [
    ViewStudentProgressStoryDef,
    SetStudentOutcomeStoryDef,
    ViewStudentHistoryStoryDef,
    ViewStreamStoryDef,
    DecideEnrollmentRequestStoryDef,
  ],
});
