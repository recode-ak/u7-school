import {
  LearningUiModuleDef,
  MentoringUiModuleDef,
  OpenSchoolUiSetDef,
  StreamsUiModuleDef,
} from '@u7-scl/ui';
import {
  type AnyUiModuleDef,
  AppCodeLoaders,
  CodeLoader,
  CodeLoaders,
  UiSetDef,
} from 'dmg-ui';
import { learningCodes } from './learning-codes';

/**
 * Набор `learning` под именем и приложением полного набора: тесты кода экранов
 * не зависят от прочих модулей (UI-06). «⬅️ К потоку», итог и история шагов ведут
 * в чужие модули, поэтому в наборе и они — с пустым реестром: код чужого экрана в тесте не
 * открывается, адрес перехода — открывается.
 */
export class LearningTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор учёбы и потоков для тестов кода программы.',
    app: OpenSchoolUiSetDef.app,
    modules: [LearningUiModuleDef, StreamsUiModuleDef, MentoringUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора: настоящий для учёбы, пустой для чужих модулей. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(LearningTestSet.SET, [
      learningCodes(),
      LearningTestSet.foreign(StreamsUiModuleDef),
      LearningTestSet.foreign(MentoringUiModuleDef),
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
