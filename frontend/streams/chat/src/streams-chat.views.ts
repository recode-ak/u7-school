import { StreamsUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { StreamCatalogView } from './browse-streams/stream-catalog.view';
import { StreamNextView } from './choose-next/stream-next.view';
import { GroupRequestView } from './decide-group-join/group-request.view';
import { StreamEnrollView } from './enroll-in-stream/stream-enroll.view';
import { StreamEnrolledView } from './enroll-in-stream/stream-enrolled.view';
import { CandidateNoticeView } from './manage-stream/candidate-notice.view';
import { RemoveCandidateView } from './manage-stream/remove-candidate.view';
import { StreamCompletedView } from './manage-stream/stream-completed.view';
import { StreamTopicFinishedView } from './manage-stream/stream-topic-finished.view';
import { StreamTopicWelcomeView } from './manage-stream/stream-topic-welcome.view';
import { StudentGroupLeftView } from './manage-stream/student-group-left.view';
import { StudentLeftView } from './manage-stream/student-left.view';
import { StudentRemovedView } from './manage-stream/student-removed.view';
import { StudyStalledView } from './manage-stream/study-stalled.view';
import { TopicRemovalSoonView } from './manage-stream/topic-removal-soon.view';
import { StreamCreateView } from './new-stream/stream-create.view';
import { StreamModulePickView } from './new-stream/stream-module-pick.view';
import { AlumniReviewView } from './review-alumni/alumni-review.view';
import { AlumniReviewDueView } from './review-alumni/alumni-review-due.view';
import { GroupOutsidersView } from './review-outsiders/group-outsiders.view';
import { GroupJoinRequestView } from './student-group/group-join-request.view';
import { StudentGroupOutsiderView } from './student-group/student-group-outsider.view';
import { StudentGroupSetupView } from './student-group/student-group-setup.view';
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
  RemoveCandidateView,
  StudyStalledView,
  CandidateNoticeView,
  StudentRemovedView,
  StudentLeftView,
  StudentGroupOutsiderView,
  StudentGroupSetupView,
  StudentGroupLeftView,
  StreamModulePickView,
  StreamCreateView,
  StreamNextView,
  GroupRequestView,
  GroupOutsidersView,
  GroupJoinRequestView,
  StreamTopicFinishedView,
  StreamTopicWelcomeView,
  StreamCompletedView,
  TopicRemovalSoonView,
  AlumniReviewView,
  AlumniReviewDueView,
  // gen:views
]);
