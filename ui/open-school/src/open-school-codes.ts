import { CodeLoader, CodeLoaders } from 'dmg-ui';
import { SchoolUiModuleDef } from './school/school.ui-module';
import { SchoolCommunityScreenDef } from './school/school-community.screen';
import type { SchoolFacts } from './school/school-facts.types';
import { SchoolHubScreenDef } from './school/school-hub.screen';
import { SchoolInfoScreenDef } from './school/school-info.screen';
import { SchoolReviewsScreenDef } from './school/school-reviews.screen';

/**
 * Реестр кода UI-модуля `school`: код экранов грузится лениво (`import()`) и
 * получает сведения о школе при сборке.
 */
export class SchoolCodes {
  private constructor() {}

  /** Загрузчики кода всех экранов модуля над сведениями `facts`. */
  static of(facts: SchoolFacts): CodeLoaders {
    return CodeLoaders.of(SchoolUiModuleDef, [
      CodeLoader.screen(
        SchoolHubScreenDef,
        async () =>
          new (await import('./school/school-hub.scode')).SchoolHubScreenCode(
            facts,
          ),
      ),
      CodeLoader.screen(
        SchoolInfoScreenDef,
        async () =>
          new (await import('./school/school-info.scode')).SchoolInfoScreenCode(
            facts,
          ),
      ),
      CodeLoader.screen(
        SchoolCommunityScreenDef,
        async () =>
          new (
            await import('./school/school-community.scode')
          ).SchoolCommunityScreenCode(facts),
      ),
      CodeLoader.screen(
        SchoolReviewsScreenDef,
        async () =>
          new (
            await import('./school/school-reviews.scode')
          ).SchoolReviewsScreenCode(facts),
      ),
    ]);
  }
}
