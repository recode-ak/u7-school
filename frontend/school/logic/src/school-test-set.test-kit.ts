import { OpenSchoolUiSetDef, SchoolUiModuleDef } from '@u7-scl/ui';
import { AppCodeLoaders, UiSetDef } from 'dmg-ui';
import { SchoolCodes } from './school-codes';
import type { SchoolFacts } from './school-facts.types';

/**
 * Набор из одного модуля `school` под именем и приложением полного набора:
 * тесты кода экранов не зависят от прочих модулей набора (UI-06).
 */
export class SchoolTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор из одного модуля школы для тестов её кода.',
    app: OpenSchoolUiSetDef.app,
    modules: [SchoolUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора над сведениями школы. */
  static codes(facts: SchoolFacts): AppCodeLoaders {
    return AppCodeLoaders.ofSet(SchoolTestSet.SET, [SchoolCodes.of(facts)]);
  }
}
