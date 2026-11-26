import { CoursesUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { CourseWishView } from './wish-course/course-wish.view';
import { ModuleWishView } from './wish-module/module-wish.view';
// gen:imports

/** Представления модуля `courses` в канале `chat`. */
export const coursesChatViews = ChatViews.of(CoursesUiModuleDef, [
  CourseWishView,
  ModuleWishView,
  // gen:views
]);
