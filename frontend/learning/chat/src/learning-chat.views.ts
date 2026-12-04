import { LearningUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { StudyHubView } from './my-study/study-hub.view';
import { ProgramLessonView } from './view-program/program-lesson.view';
import { ProgramProjectView } from './view-program/program-project.view';
import { ProgramStepView } from './view-program/program-step.view';
import { StreamProgramView } from './view-program/stream-program.view';
// gen:imports

/** Представления модуля `learning` в канале `chat`. */
export const learningChatViews = ChatViews.of(LearningUiModuleDef, [
  StreamProgramView,
  ProgramProjectView,
  ProgramLessonView,
  ProgramStepView,
  StudyHubView,
  // gen:views
]);
