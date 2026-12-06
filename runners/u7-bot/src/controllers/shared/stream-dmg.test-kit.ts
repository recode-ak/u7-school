import { PeerReviewModuleDef } from '@u7-scl/domain/peer-review/contract';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import {
  dispatchOver,
  Refusal,
  refuse,
  type UcAnswers,
} from './uc-dispatch.test-kit';

export { Refusal, refuse, type UcAnswers };

/** Мок `appApi.dispatch` модулей `stream`, `peer-review` и `user` (по умолчанию). */
export function dmgDispatch(
  answers: UcAnswers,
  modules: readonly unknown[] = [
    StreamModuleDef,
    PeerReviewModuleDef,
    UserModuleDef,
  ],
) {
  return dispatchOver(answers, modules);
}
