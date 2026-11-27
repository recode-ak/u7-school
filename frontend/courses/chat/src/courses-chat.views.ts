import { CoursesUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { StreamInviteView } from './answer-invite/stream-invite.view';
import { WishInvitedView } from './answer-invite/wish-invited.view';
import { CourseCardView } from './browse-courses/course-card.view';
import { LessonCardView } from './browse-courses/lesson-card.view';
import { ModuleCardView } from './browse-courses/module-card.view';
import { ProjectCardView } from './browse-courses/project-card.view';
import { StageCardView } from './browse-courses/stage-card.view';
import { WishConfirmedView } from './shared/wish-confirmed.view';
import { CourseWishView } from './wish-course/course-wish.view';
import { ModuleWishView } from './wish-module/module-wish.view';
// gen:imports

/** Представления модуля `courses` в канале `chat`. */
export const coursesChatViews = ChatViews.of(CoursesUiModuleDef, [
  CourseWishView,
  ModuleWishView,
  CourseCardView,
  StageCardView,
  ModuleCardView,
  ProjectCardView,
  LessonCardView,
  StreamInviteView,
  WishInvitedView,
  WishConfirmedView,
  // gen:views
]);
