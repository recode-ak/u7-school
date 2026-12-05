import {
  LearningUiModuleDef,
  ProgramLessonScreenDef,
  ProgramProjectScreenDef,
  ProgramStepScreenDef,
  SessionReminderNotificationDef,
  SessionTimedOutNotificationDef,
  StepDoneScreenDef,
  StreamProgramScreenDef,
  StudyHubScreenDef,
  StudyProgressScreenDef,
  StudyStepScreenDef,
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
          await import('./shared/stream-program.scode')
        ).StreamProgramScreenCode(),
    ),
    CodeLoader.screen(
      ProgramProjectScreenDef,
      async () =>
        new (
          await import('./shared/program-project.scode')
        ).ProgramProjectScreenCode(),
    ),
    CodeLoader.screen(
      ProgramLessonScreenDef,
      async () =>
        new (
          await import('./shared/program-lesson.scode')
        ).ProgramLessonScreenCode(),
    ),
    CodeLoader.screen(
      ProgramStepScreenDef,
      async () =>
        new (
          await import('./shared/program-step.scode')
        ).ProgramStepScreenCode(),
    ),
    CodeLoader.screen(
      StudyHubScreenDef,
      async () =>
        new (await import('./my-study/study-hub.scode')).StudyHubScreenCode(),
    ),
    CodeLoader.screen(
      StudyProgressScreenDef,
      async () =>
        new (
          await import('./my-study/study-progress.scode')
        ).StudyProgressScreenCode(),
    ),
    CodeLoader.screen(
      StepDoneScreenDef,
      async () =>
        new (await import('./my-study/step-done.scode')).StepDoneScreenCode(),
    ),
    CodeLoader.notification(
      SessionReminderNotificationDef,
      async () =>
        new (
          await import('./my-study/session-reminder.ncode')
        ).SessionReminderNotificationCode(),
    ),
    CodeLoader.notification(
      SessionTimedOutNotificationDef,
      async () =>
        new (
          await import('./my-study/session-timed-out.ncode')
        ).SessionTimedOutNotificationCode(),
    ),
    CodeLoader.screen(
      StudyStepScreenDef,
      async () =>
        new (await import('./my-study/study-step.scode')).StudyStepScreenCode(),
    ),
    // gen:codes
  ]);
