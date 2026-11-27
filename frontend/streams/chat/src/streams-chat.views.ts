import { StreamsUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { StreamCatalogView } from './browse-streams/stream-catalog.view';
import { StreamEnrollView } from './enroll-in-stream/stream-enroll.view';
import { StreamEnrolledView } from './enroll-in-stream/stream-enrolled.view';
import { ProgramLessonView } from './view-stream/program-lesson.view';
import { ProgramProjectView } from './view-stream/program-project.view';
import { ProgramStepView } from './view-stream/program-step.view';
import { StreamCardView } from './view-stream/stream-card.view';
import { StreamDetailsView } from './view-stream/stream-details.view';
import { StreamLeftView } from './view-stream/stream-left.view';
import { StreamProgramView } from './view-stream/stream-program.view';
// gen:imports

/** Представления модуля `streams` в канале `chat`. */
export const streamsChatViews = ChatViews.of(StreamsUiModuleDef, [
  StreamCatalogView,
  StreamCardView,
  StreamDetailsView,
  StreamProgramView,
  ProgramProjectView,
  ProgramLessonView,
  ProgramStepView,
  StreamEnrollView,
  StreamEnrolledView,
  StreamLeftView,
  // gen:views
]);
