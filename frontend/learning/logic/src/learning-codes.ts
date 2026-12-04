import {
  LearningUiModuleDef,
  ProgramLessonScreenDef,
  ProgramProjectScreenDef,
  ProgramStepScreenDef,
  StepDoneScreenDef,
  StreamProgramScreenDef,
  StudyHubScreenDef,
} from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
// gen:imports

/** Реестр кода модуля `learning`. */
export const learningCodes = (): CodeLoaders =>
  CodeLoaders.of(LearningUiModuleDef, [
    CodeLoader.screen(
      StreamProgramScreenDef,
      async () =>
        new (
          await import('./view-program/stream-program.scode')
        ).StreamProgramScreenCode(),
    ),
    CodeLoader.screen(
      ProgramProjectScreenDef,
      async () =>
        new (
          await import('./view-program/program-project.scode')
        ).ProgramProjectScreenCode(),
    ),
    CodeLoader.screen(
      ProgramLessonScreenDef,
      async () =>
        new (
          await import('./view-program/program-lesson.scode')
        ).ProgramLessonScreenCode(),
    ),
    CodeLoader.screen(
      ProgramStepScreenDef,
      async () =>
        new (
          await import('./view-program/program-step.scode')
        ).ProgramStepScreenCode(),
    ),
    CodeLoader.screen(
      StudyHubScreenDef,
      async () =>
        new (await import('./my-study/study-hub.scode')).StudyHubScreenCode(),
    ),
    CodeLoader.screen(
      StepDoneScreenDef,
      async () =>
        new (
          await import('./view-program/step-done.scode')
        ).StepDoneScreenCode(),
    ),
    // gen:codes
  ]);
