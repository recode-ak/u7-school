import {
  CourseCardScreenDef,
  CoursesUiModuleDef,
  CourseWishScreenDef,
  LessonCardScreenDef,
  ModuleCardScreenDef,
  ModuleWishScreenDef,
  ProjectCardScreenDef,
  StageCardScreenDef,
} from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
// gen:imports

/** Реестр кода модуля `courses`. */
export const coursesCodes = (): CodeLoaders =>
  CodeLoaders.of(CoursesUiModuleDef, [
    CodeLoader.screen(
      CourseWishScreenDef,
      async () =>
        new (
          await import('./wish-course/course-wish.scode')
        ).CourseWishScreenCode(),
    ),
    CodeLoader.screen(
      ModuleWishScreenDef,
      async () =>
        new (
          await import('./wish-module/module-wish.scode')
        ).ModuleWishScreenCode(),
    ),
    CodeLoader.screen(
      CourseCardScreenDef,
      async () =>
        new (
          await import('./browse-courses/course-card.scode')
        ).CourseCardScreenCode(),
    ),
    CodeLoader.screen(
      StageCardScreenDef,
      async () =>
        new (
          await import('./browse-courses/stage-card.scode')
        ).StageCardScreenCode(),
    ),
    CodeLoader.screen(
      ModuleCardScreenDef,
      async () =>
        new (
          await import('./browse-courses/module-card.scode')
        ).ModuleCardScreenCode(),
    ),
    CodeLoader.screen(
      ProjectCardScreenDef,
      async () =>
        new (
          await import('./browse-courses/project-card.scode')
        ).ProjectCardScreenCode(),
    ),
    CodeLoader.screen(
      LessonCardScreenDef,
      async () =>
        new (
          await import('./browse-courses/lesson-card.scode')
        ).LessonCardScreenCode(),
    ),
    // gen:codes
  ]);
