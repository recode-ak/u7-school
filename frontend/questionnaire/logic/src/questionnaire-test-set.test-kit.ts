import {
  CoursesUiModuleDef,
  OpenSchoolUiSetDef,
  QuestionnaireUiModuleDef,
} from '@u7-scl/ui';
import {
  type AnyUiModuleDef,
  AppCodeLoaders,
  CodeLoader,
  CodeLoaders,
  UiSetDef,
} from 'dmg-ui';
import { questionnaireCodes } from './questionnaire-codes';

/**
 * Набор `questionnaire` под именем и приложением полного набора: тесты кода
 * экрана и уведомлений не зависят от прочих модулей набора (UI-06). Ссылка
 * уведомления «анкета закрыта» ведёт на экран желания курса, поэтому в наборе
 * и модуль курсов — с пустым реестром: код чужого экрана в тесте не
 * открывается, адрес перехода — открывается. Восьмая копия `foreign`
 * (DISC-UI-15): общий помощник появится вместе с `CodeLoaders.unused` пакета.
 */
export class QuestionnaireTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор анкеты и курсов для тестов кода анкеты.',
    app: OpenSchoolUiSetDef.app,
    modules: [QuestionnaireUiModuleDef, CoursesUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора: настоящий для анкеты, пустой для чужих модулей. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(QuestionnaireTestSet.SET, [
      questionnaireCodes(),
      QuestionnaireTestSet.foreign(CoursesUiModuleDef),
    ]);
  }

  /** Реестр модуля, чей код не нужен: загрузка любого экрана — бросок. */
  private static foreign(module: AnyUiModuleDef): CodeLoaders {
    const absent = async (): Promise<never> => {
      throw new Error(`код модуля ${module.name} в этом наборе не нужен`);
    };
    return CodeLoaders.of(module, [
      ...module.screens.map((screen) => CodeLoader.screen(screen, absent)),
      ...(module.notifications ?? []).map((notification) =>
        CodeLoader.notification(notification, absent),
      ),
    ]);
  }
}
