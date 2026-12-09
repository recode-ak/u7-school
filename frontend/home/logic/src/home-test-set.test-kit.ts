import {
  CoursesUiModuleDef,
  HomeUiModuleDef,
  LearningUiModuleDef,
  MentoringUiModuleDef,
  OpenSchoolUiSetDef,
  ProfileUiModuleDef,
  SchoolUiModuleDef,
} from '@u7-scl/ui';
import {
  type AnyUiModuleDef,
  AppCodeLoaders,
  CodeLoader,
  CodeLoaders,
  UiSetDef,
} from 'dmg-ui';
import { homeCodes } from './home-codes';

/**
 * Набор `home` под именем и приложением полного набора: тесты кода экрана не
 * зависят от прочих модулей (UI-06). Двери меню ведут в школу, курсы, учёбу,
 * менторинг и профиль — чужие модули, поэтому в наборе и они, с пустым
 * реестром: код чужого экрана в тесте не открывается, адрес перехода —
 * открывается.
 */
export class HomeTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор главного меню и его дверей для тестов кода меню.',
    app: OpenSchoolUiSetDef.app,
    modules: [
      HomeUiModuleDef,
      SchoolUiModuleDef,
      CoursesUiModuleDef,
      LearningUiModuleDef,
      MentoringUiModuleDef,
      ProfileUiModuleDef,
    ],
  });

  private constructor() {}

  /** Реестр кода набора: настоящий для меню, пустой для чужих модулей. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(HomeTestSet.SET, [
      homeCodes(),
      HomeTestSet.foreign(SchoolUiModuleDef),
      HomeTestSet.foreign(CoursesUiModuleDef),
      HomeTestSet.foreign(LearningUiModuleDef),
      HomeTestSet.foreign(MentoringUiModuleDef),
      HomeTestSet.foreign(ProfileUiModuleDef),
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
