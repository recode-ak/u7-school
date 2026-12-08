import {
  CloseLeftCampaignErDef,
  type PeerReviewModuleDef,
} from '@u7-scl/domain/peer-review';
import { ok } from 'dmg-core';
import {
  type ReactionEnvelopeOf,
  ReactionFromDef,
  type UnitOfWork,
} from 'dmg-core/app';
import type { PeerReviewDeps } from '../../peer-review.module';

type Def = typeof CloseLeftCampaignErDef;

/**
 * Закрытие окна «ушёл» вернувшегося студента: кампании нет (событие обогнало
 * создание, состав был недоступен) — успех без записи; закрыто ли уже окно,
 * решает `closeWindow` (идемпотентность — в Ar).
 */
export class CloseLeftCampaignEr extends ReactionFromDef<Def, PeerReviewDeps> {
  constructor(deps: PeerReviewDeps, module: typeof PeerReviewModuleDef) {
    super(CloseLeftCampaignErDef, deps, module);
  }

  protected async react(event: ReactionEnvelopeOf<Def>, uow: UnitOfWork) {
    const { campaigns } = this.resolve;
    const left = await campaigns.findByFate(
      event.payload.streamId,
      event.payload.userId,
      'left',
    );
    if (!left) return ok();

    const closed = left.closeWindow(this.now());
    if (!closed.ok) return closed;
    // Окно уже закрыто — Ar ничего не изменил, версия не выросла: UoW записал
    // бы агрегат как есть, а повтор доставки не должен писать (D-47).
    if (left.version !== left.storedVersion) uow.register(left, campaigns);
    return ok();
  }
}
