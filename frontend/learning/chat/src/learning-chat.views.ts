import { LearningUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { SessionReminderView } from './my-study/session-reminder.view';
import { SessionTimedOutView } from './my-study/session-timed-out.view';
import { StepDoneView } from './my-study/step-done.view';
import { StudyHubView } from './my-study/study-hub.view';
import { StudyProgressView } from './my-study/study-progress.view';
import { StudyStepView } from './my-study/study-step.view';
import { ProgramLessonView } from './shared/program-lesson.view';
import { ProgramProjectView } from './shared/program-project.view';
import { ProgramStepView } from './shared/program-step.view';
import { StreamProgramView } from './shared/stream-program.view';
// gen:imports

/** Представления модуля `learning` в канале `chat`. */
export const learningChatViews = ChatViews.of(LearningUiModuleDef, [
  StreamProgramView,
  ProgramProjectView,
  ProgramLessonView,
  ProgramStepView,
  StudyHubView,
  StudyProgressView,
  SessionReminderView,
  SessionTimedOutView,
  StepDoneView,
  StudyStepView,
  // gen:views
]);
