import {
  LearningUiModuleDef,
  MentoringUiModuleDef,
  OpenSchoolUiSetDef,
  PeerReviewUiModuleDef,
  ProfileUiModuleDef,
  StreamsUiModuleDef,
} from '@u7-scl/ui';
import {
  type AnyUiModuleDef,
  AppCodeLoaders,
  CodeLoader,
  CodeLoaders,
  UiSetDef,
} from 'dmg-ui';
import { mentoringCodes } from './mentoring-codes';

/**
 * Набор `mentoring` под именем и приложением полного набора: тесты кода
 * экранов не зависят от прочих модулей (UI-06). Переходы ведут в карточку
 * потока, мастер потока, прогресс студента и хаб отзывов — чужие модули, поэтому в наборе и
 * они, с пустым реестром: код чужого экрана в тесте не открывается, адрес
 * перехода — открывается.
 */
export class MentoringTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description:
      'Набор менторинга, потоков и учёбы для тестов кода менторинга.',
    app: OpenSchoolUiSetDef.app,
    modules: [
      MentoringUiModuleDef,
      StreamsUiModuleDef,
      LearningUiModuleDef,
      PeerReviewUiModuleDef,
      ProfileUiModuleDef,
    ],
  });

  private constructor() {}

  /** Реестр кода набора: настоящий для менторинга, пустой для чужих модулей. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(MentoringTestSet.SET, [
      mentoringCodes(),
      MentoringTestSet.foreign(StreamsUiModuleDef),
      MentoringTestSet.foreign(LearningUiModuleDef),
      MentoringTestSet.foreign(PeerReviewUiModuleDef),
      MentoringTestSet.foreign(ProfileUiModuleDef),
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
