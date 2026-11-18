import { OpenSchoolAppDef } from '@u7-scl/domain';
import { UiSetDef } from 'dmg-ui';
import { SchoolUiModuleDef } from './school/school.ui-module';

/** Набор UI платформы поверх доменного приложения `open-school` (D-OS-1). */
export const OpenSchoolUiSetDef = UiSetDef.define({
  name: 'openSchoolUi',
  label: 'UI платформы',
  description: 'Набор UI-модулей поверх доменного приложения платформы.',
  app: OpenSchoolAppDef,
  modules: [SchoolUiModuleDef],
});
