import {
  OpenSchoolUiSetDef,
  PeerReviewUiModuleDef,
  StreamsUiModuleDef,
} from '@u7-scl/ui';
import {
  type AnyUiModuleDef,
  AppCodeLoaders,
  CodeLoader,
  CodeLoaders,
  UiSetDef,
} from 'dmg-ui';
import { streamsCodes } from './streams-codes';

/**
 * Набор `streams` под именем и приложением полного набора: тесты кода экранов
 * не зависят от прочих модулей (UI-06). Переход карточки на отзывы потока
 * ведёт в чужой модуль, поэтому в наборе и он — с пустым реестром: код чужого
 * экрана в тесте не открывается, адрес перехода — открывается.
 */
export class StreamsTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор потоков и отзывов для тестов кода потоков.',
    app: OpenSchoolUiSetDef.app,
    modules: [StreamsUiModuleDef, PeerReviewUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора: настоящий для потоков, пустой для чужих модулей. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(StreamsTestSet.SET, [
      streamsCodes(),
      StreamsTestSet.foreign(PeerReviewUiModuleDef),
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
