import { OpenSchoolUiSetDef, PeerReviewUiModuleDef } from '@u7-scl/ui';
import { AppCodeLoaders, UiSetDef } from 'dmg-ui';
import { peerReviewCodes } from './peer-review-codes';

/**
 * Набор из одного модуля `peer-review` под именем и приложением полного набора:
 * тесты кода экранов не зависят от прочих модулей набора (UI-06).
 */
export class PeerReviewTestSet {
  private static readonly SET = UiSetDef.define({
    name: OpenSchoolUiSetDef.name,
    label: 'UI платформы',
    description: 'Набор из одного модуля отзывов для тестов его кода.',
    app: OpenSchoolUiSetDef.app,
    modules: [PeerReviewUiModuleDef],
  });

  private constructor() {}

  /** Реестр кода набора. */
  static codes(): AppCodeLoaders {
    return AppCodeLoaders.ofSet(PeerReviewTestSet.SET, [peerReviewCodes()]);
  }
}
