import {
  CoursesUiModuleDef,
  CourseWishScreenDef,
  ModuleWishScreenDef,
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
    // gen:codes
  ]);
