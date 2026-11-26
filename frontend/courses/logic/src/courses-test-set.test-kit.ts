import { CoursesUiModuleDef, OpenSchoolUiSetDef } from '@u7-scl/ui';
import { AppCodeLoaders, UiSetDef } from 'dmg-ui';
import { coursesCodes } from './courses-codes';

/**
 * Набор из одного модуля `courses` под именем и приложением полного набора:
 * тесты кода экранов не зависят от прочих модулей набора (UI-06).
 */
export class CoursesTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор из одного модуля курсов для тестов его кода.',
    app: OpenSchoolUiSetDef.app,
    modules: [CoursesUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(CoursesTestSet.SET, [coursesCodes()]);
  }
}
