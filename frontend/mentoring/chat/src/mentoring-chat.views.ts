import { MentoringUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { MentorStreamsView } from './my-streams/mentor-streams.view';
import { StudentOutcomeView } from './set-student-outcome/student-outcome.view';
import { StudentHistoryView } from './view-student-history/student-history.view';
// gen:imports

/** Представления модуля `mentoring` в канале `chat`. */
export const mentoringChatViews = ChatViews.of(MentoringUiModuleDef, [
  MentorStreamsView,
  StudentOutcomeView,
  StudentHistoryView,
  // gen:views
]);
