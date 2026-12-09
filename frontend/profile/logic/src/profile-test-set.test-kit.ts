import { OpenSchoolUiSetDef, ProfileUiModuleDef } from '@u7-scl/ui';
import { AppCodeLoaders, UiSetDef } from 'dmg-ui';
import { ProfileCodes } from './profile-codes';

/** Адрес группы сообщества, который сборка передаёт коду профиля. */
export const COMMUNITY_URL = 'https://t.me/+communityInvite';

/**
 * Набор `profile` под именем и приложением полного набора: тесты кода экрана
 * не зависят от прочих модулей (UI-06). Экраны профиля ведут только друг к
 * другу, чужих модулей в наборе нет.
 */
export class ProfileTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор профиля для тестов кода профиля.',
    app: OpenSchoolUiSetDef.app,
    modules: [ProfileUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора: настоящий код профиля с данными сборки теста. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(ProfileTestSet.SET, [
      ProfileCodes.of({ communityUrl: COMMUNITY_URL }),
    ]);
  }
}
