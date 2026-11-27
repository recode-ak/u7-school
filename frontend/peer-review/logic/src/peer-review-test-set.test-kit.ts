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
import { peerReviewCodes } from './peer-review-codes';

/**
 * Набор `peer-review` под именем и приложением полного набора: тесты кода
 * экранов не зависят от прочих модулей набора (UI-06). Отзывы потока ведут
 * переходом в карточку потока, поэтому в наборе и модуль потоков — с пустым
 * реестром: код чужого экрана в тесте не открывается, адрес перехода —
 * открывается.
 */
export class PeerReviewTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор отзывов и потоков для тестов кода отзывов.',
    app: OpenSchoolUiSetDef.app,
    modules: [PeerReviewUiModuleDef, StreamsUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(PeerReviewTestSet.SET, [
      peerReviewCodes(),
      PeerReviewTestSet.foreign(StreamsUiModuleDef),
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
