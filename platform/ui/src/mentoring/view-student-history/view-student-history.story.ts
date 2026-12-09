import { type AnyStoryDef, StoryDef } from 'dmg-ui';
import { ViewStudentProgressStoryDef } from '../../learning/view-student-progress/view-student-progress.story';
import { ViewProfileStoryDef } from '../../profile/view-profile/view-profile.story';
import { StudentHistoryScreenDef } from './student-history.screen';
// gen:imports

/**
 * История шагов студента: один экран-список. Возврат — к прогрессу студента
 * (`viewStudentProgress`, связь `leads`). Вход — «📜 История шагов» на
 * прогрессе студента и `/link`.
 */
export const ViewStudentHistoryStoryDef = StoryDef.define({
  name: 'viewStudentHistory',
  label: 'История шагов',
  description:
    'Человек смотрит, когда и какие шаги выдавались студенту и когда он их прошёл; история публична, как прогресс.',
  hint: 'Когда и какие шаги прошёл студент',
  callers: ['user'],
  goal: 'чтобы увидеть, как студент продвигался шаг за шагом',
  start: StudentHistoryScreenDef,
  screens: [
    StudentHistoryScreenDef,
    // gen:screens
  ],
  outcomes: {},
  leads: (): readonly AnyStoryDef[] => [
    ViewStudentProgressStoryDef,
    ViewProfileStoryDef,
  ],
});
