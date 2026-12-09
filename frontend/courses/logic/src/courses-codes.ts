import {
  CourseCardScreenDef,
  CoursesUiModuleDef,
  CourseWishScreenDef,
  LessonCardScreenDef,
  ModuleCardScreenDef,
  ModuleWishScreenDef,
  ProjectCardScreenDef,
  StageCardScreenDef,
  StreamInviteScreenDef,
  WishConfirmedNotificationDef,
  WishInvitedNotificationDef,
} from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
import type { CoursesFacts } from './courses-facts.types';
// gen:imports

/**
 * Реестр кода модуля `courses`. Адрес сообщества школы (`facts.communityUrl`)
 * получает приглашение на поток: связь с ментором без ника.
 */
export const coursesCodes = (facts: CoursesFacts): CodeLoaders =>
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
    CodeLoader.screen(
      StreamInviteScreenDef,
      async () =>
        new (
          await import('./answer-invite/stream-invite.scode')
        ).StreamInviteScreenCode(facts.communityUrl),
    ),
    CodeLoader.notification(
      WishInvitedNotificationDef,
      async () =>
        new (
          await import('./answer-invite/wish-invited.ncode')
        ).WishInvitedNotificationCode(),
    ),
    CodeLoader.notification(
      WishConfirmedNotificationDef,
      async () =>
        new (
          await import('./shared/wish-confirmed.ncode')
        ).WishConfirmedNotificationCode(),
    ),
    // gen:codes
  ]);
