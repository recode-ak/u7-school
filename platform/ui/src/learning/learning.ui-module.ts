import { UiModuleDef } from 'dmg-ui';
import { MyStudyStoryDef } from './my-study/my-study.story';
import { SessionReminderNotificationDef } from './my-study/session-reminder.notification';
import { SessionTimedOutNotificationDef } from './my-study/session-timed-out.notification';
import { StepDoneScreenDef } from './my-study/step-done.screen';
import { StudyHubScreenDef } from './my-study/study-hub.screen';
import { StudyProgressScreenDef } from './my-study/study-progress.screen';
import { StudyStepScreenDef } from './my-study/study-step.screen';
import { ProgramLessonScreenDef } from './shared/program-lesson.screen';
import { ProgramProjectScreenDef } from './shared/program-project.screen';
import { ProgramStepScreenDef } from './shared/program-step.screen';
import { StreamProgramScreenDef } from './shared/stream-program.screen';
import { ViewProgramStoryDef } from './view-program/view-program.story';
// gen:imports

/** UI-модуль `learning`: программа модуля для любого читателя и учёба студента. */
export const LearningUiModuleDef = UiModuleDef.define({
  name: 'learning',
  label: 'Моя учёба',
  description:
    'Программа модуля для любого читателя и учёба студента: проекты, уроки и шаги.',
  screens: [
    StreamProgramScreenDef,
    ProgramProjectScreenDef,
    ProgramLessonScreenDef,
    ProgramStepScreenDef,
    StudyHubScreenDef,
    StepDoneScreenDef,
    StudyProgressScreenDef,
    StudyStepScreenDef,
    // gen:screens
  ],
  stories: [
    ViewProgramStoryDef,
    MyStudyStoryDef,
    // gen:stories
  ],
  notifications: [
    SessionReminderNotificationDef,
    SessionTimedOutNotificationDef,
    // gen:notifications
  ],
});
