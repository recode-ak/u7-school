import { UiModuleDef } from 'dmg-ui';
import { CourseWishScreenDef } from './wish-course/course-wish.screen';
import { WishCourseStoryDef } from './wish-course/wish-course.story';
import { ModuleWishScreenDef } from './wish-module/module-wish.screen';
import { WishModuleStoryDef } from './wish-module/wish-module.story';

/** UI-модуль `courses`: желания курса и модуля. */
export const CoursesUiModuleDef = UiModuleDef.define({
  name: 'courses',
  label: 'Курсы',
  description: 'Курсы и модули: желание пройти, анкета, отмена.',
  screens: [CourseWishScreenDef, ModuleWishScreenDef],
  stories: [WishCourseStoryDef, WishModuleStoryDef],
  notifications: [],
});
