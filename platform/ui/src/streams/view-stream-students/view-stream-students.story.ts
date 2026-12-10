import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStudentProgressStoryDef } from '../../learning/view-student-progress/view-student-progress.story';
import { SetStudentOutcomeStoryDef } from '../../mentoring/set-student-outcome/set-student-outcome.story';
import { ViewStudentHistoryStoryDef } from '../../mentoring/view-student-history/view-student-history.story';
import { ViewAuthoringStoryDef } from '../../profile/view-authoring/view-authoring.story';
import { ViewMentoringStoryDef } from '../../profile/view-mentoring/view-mentoring.story';
import { ViewProfileStoryDef } from '../../profile/view-profile/view-profile.story';
import { ViewReviewsStoryDef } from '../../profile/view-reviews/view-reviews.story';
import { ViewStreamStoryDef } from '../view-stream/view-stream.story';
import { StreamCompareScreenDef } from './stream-compare.screen';
import { StudentCardScreenDef } from './student-card.screen';

/**
 * Студенты потока: карточка студента (два входа — по потоку и по человеку) с
 * листанием и таблица сравнения. Карточка ведёт к прогрессу
 * (`viewStudentProgress`), итогу (`setStudentOutcome`), истории шагов
 * (`viewStudentHistory`), потоку (`viewStream`), профилю (`viewProfile`) и окнам человека — «Менторство»,
 * «Авторство» и «Отзывы» (`viewMentoring`, `viewAuthoring`, `viewReviews`): все связи — `leads`; сравнение — второй экран той же
 * сторис. Входы — действие «Студенты» карточки потока, «Студенчество» и
 * «Менторство» профиля и `/link`.
 */
export const ViewStreamStudentsStoryDef = StoryDef.define({
  name: 'viewStreamStudents',
  label: 'Студенты потока',
  description:
    'Человек смотрит, кто учится в потоке и как продвигается: карточка студента с листанием — по потоку (с итогами потока) или по человеку (с итогами его учёбы), таблица сравнения с сортировками; открывает прогресс, итог, историю шагов и отзывы о студенте или возвращается к потоку.',
  hint: 'Узнай, как идёт учёба в потоке',
  callers: ['user'],
  goal: 'чтобы увидеть, как продвигается поток, и найти студента, которому нужно внимание',
  start: StudentCardScreenDef,
  screens: [StudentCardScreenDef, StreamCompareScreenDef],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [
    ViewStudentProgressStoryDef,
    SetStudentOutcomeStoryDef,
    ViewStudentHistoryStoryDef,
    ViewStreamStoryDef,
    ViewProfileStoryDef,
    ViewMentoringStoryDef,
    ViewAuthoringStoryDef,
    ViewReviewsStoryDef,
  ],
});
