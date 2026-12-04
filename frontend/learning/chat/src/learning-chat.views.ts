import { LearningUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { StudyHubView } from './my-study/study-hub.view';
import { StudyProgressView } from './my-study/study-progress.view';
import { ProgramLessonView } from './shared/program-lesson.view';
import { ProgramProjectView } from './shared/program-project.view';
import { ProgramStepView } from './shared/program-step.view';
import { StepDoneView } from './shared/step-done.view';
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
  StepDoneView,
  // gen:views
]);
