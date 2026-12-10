import {
  ProfileAuthoringScreenDef,
  ProfileMentoringScreenDef,
  ProfileReviewsScreenDef,
  ProfileScreenDef,
  ProfileSettingsScreenDef,
  ProfileUiModuleDef,
} from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
import type { ProfileFacts } from './profile-facts.types';
// gen:imports

/**
 * Реестр кода UI-модуля `profile`: код экранов грузится лениво (`import()`),
 * карточка получает ссылку на сообщество школы при сборке.
 */
export class ProfileCodes {
  private constructor() {}

  /** Загрузчики кода всех экранов модуля над сведениями `facts`. */
  static of(facts: ProfileFacts): CodeLoaders {
    return CodeLoaders.of(ProfileUiModuleDef, [
      CodeLoader.screen(
        ProfileScreenDef,
        async () =>
          new (await import('./view-profile/profile.scode')).ProfileScreenCode(
            facts,
          ),
      ),
      CodeLoader.screen(
        ProfileSettingsScreenDef,
        async () =>
          new (
            await import('./edit-profile/profile-settings.scode')
          ).ProfileSettingsScreenCode(),
      ),
      CodeLoader.screen(
        ProfileMentoringScreenDef,
        async () =>
          new (
            await import('./shared/profile-mentoring.scode')
          ).ProfileMentoringScreenCode(),
      ),
      CodeLoader.screen(
        ProfileAuthoringScreenDef,
        async () =>
          new (
            await import('./shared/profile-authoring.scode')
          ).ProfileAuthoringScreenCode(),
      ),
      CodeLoader.screen(
        ProfileReviewsScreenDef,
        async () =>
          new (
            await import('./shared/profile-reviews.scode')
          ).ProfileReviewsScreenCode(),
      ),
      // gen:codes
    ]);
  }
}
