import { ForeignCodes } from '@u7-scl/fe-app/testing';
import {
  OpenSchoolUiSetDef,
  ProfileUiModuleDef,
  TasksUiModuleDef,
} from '@u7-scl/ui';
import { AppCodeLoaders, UiSetDef } from 'dmg-ui';
import { tasksCodes } from './tasks-codes';

/**
 * Набор `tasks` под именем и приложением полного набора: тесты кода экрана не
 * зависят от прочих модулей (UI-06). «Профиль» карточки ведёт в чужой модуль,
 * поэтому в наборе и он — с пустым реестром: код чужого экрана в тесте не
 * открывается, адрес перехода — открывается.
 */
export class TasksTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор «Моих задач» и профиля для тестов кода задач.',
    app: OpenSchoolUiSetDef.app,
    modules: [TasksUiModuleDef, ProfileUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора на часах `now`: настоящий для задач, пустой для профиля. */
  static codes(now: () => number): AppCodeLoaders {
    return AppCodeLoaders.ofSet(TasksTestSet.SET, [
      tasksCodes({ now }),
      ForeignCodes.of(ProfileUiModuleDef),
    ]);
  }
}
