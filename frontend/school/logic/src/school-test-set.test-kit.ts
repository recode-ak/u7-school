import {
  OpenSchoolUiSetDef,
  SchoolUiModuleDef,
  StreamsUiModuleDef,
} from '@u7-scl/ui';
import {
  type AnyUiModuleDef,
  AppCodeLoaders,
  CodeLoader,
  CodeLoaders,
  UiSetDef,
} from 'dmg-ui';
import { SchoolCodes } from './school-codes';
import type { SchoolFacts } from './school-facts.types';

/**
 * Набор `school` под именем и приложением полного набора: тесты кода экранов
 * не зависят от прочих модулей набора (UI-06). Хаб ведёт переходом в каталог
 * потоков, поэтому в наборе и модуль потоков — с пустым реестром: код чужого
 * экрана в тесте не открывается, адрес перехода — открывается.
 */
export class SchoolTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор школы и потоков для тестов кода школы.',
    app: OpenSchoolUiSetDef.app,
    modules: [SchoolUiModuleDef, StreamsUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора над сведениями школы. */
  static codes(facts: SchoolFacts): AppCodeLoaders {
    return AppCodeLoaders.ofSet(SchoolTestSet.SET, [
      SchoolCodes.of(facts),
      SchoolTestSet.foreign(StreamsUiModuleDef),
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
