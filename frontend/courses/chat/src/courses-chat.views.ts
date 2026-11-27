import { CoursesUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { CourseCardView } from './browse-courses/course-card.view';
import { LessonCardView } from './browse-courses/lesson-card.view';
import { ModuleCardView } from './browse-courses/module-card.view';
import { ProjectCardView } from './browse-courses/project-card.view';
import { StageCardView } from './browse-courses/stage-card.view';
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
  // gen:views
]);
