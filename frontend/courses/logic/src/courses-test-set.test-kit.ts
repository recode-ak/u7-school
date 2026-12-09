import {
  CoursesUiModuleDef,
  OpenSchoolUiSetDef,
  QuestionnaireUiModuleDef,
  StreamsUiModuleDef,
} from '@u7-scl/ui';
import {
  type AnyUiModuleDef,
  AppCodeLoaders,
  CodeLoader,
  CodeLoaders,
  UiSetDef,
} from 'dmg-ui';
import { coursesCodes } from './courses-codes';

/** Ссылка на сообщество школы в заглушке: источник — параметр фабрики `coursesCodes`. */
export const COMMUNITY_URL = 'https://t.me/+school';

/**
 * Набор `courses` под именем и приложением полного набора: тесты кода экранов
 * не зависят от прочих модулей набора (UI-06). Приглашение ведёт переходом на
 * экран записи на поток, поэтому в наборе и модуль потоков — с пустым
 * реестром; так же модуль анкеты, на экран которого ведёт «Хочу»: код
 * чужого экрана в тесте не открывается, адрес перехода — открывается.
 */
export class CoursesTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор курсов и потоков для тестов кода курсов.',
    app: OpenSchoolUiSetDef.app,
    modules: [CoursesUiModuleDef, StreamsUiModuleDef, QuestionnaireUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(CoursesTestSet.SET, [
      coursesCodes({ communityUrl: COMMUNITY_URL }),
      CoursesTestSet.foreign(StreamsUiModuleDef),
      CoursesTestSet.foreign(QuestionnaireUiModuleDef),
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
