import { UiModuleDef } from 'dmg-ui';
import { MyStudyStoryDef } from './my-study/my-study.story';
import { StudyHubScreenDef } from './my-study/study-hub.screen';
import { ProgramLessonScreenDef } from './view-program/program-lesson.screen';
import { ProgramProjectScreenDef } from './view-program/program-project.screen';
import { ProgramStepScreenDef } from './view-program/program-step.screen';
import { StepDoneScreenDef } from './view-program/step-done.screen';
import { StreamProgramScreenDef } from './view-program/stream-program.screen';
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
    // gen:screens
  ],
  stories: [
    ViewProgramStoryDef,
    MyStudyStoryDef,
    // gen:stories
  ],
  notifications: [
    // gen:notifications
  ],
});
