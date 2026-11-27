import {
  GetReviewOccasionsUcDef,
  type PeerReviewModuleDef,
} from '@u7-scl/domain/peer-review';
import { type Identified, ok } from 'dmg-core';
import { type ParsedInputOf, UseCaseFromDef } from 'dmg-core/app';
import type { PeerReviewDeps } from '../../peer-review.module';

type Input = ParsedInputOf<typeof GetReviewOccasionsUcDef>;

/** Поводы отзывов: кампании по id, ничего не пишет; неизвестный id пропускается. */
export class GetReviewOccasionsUc extends UseCaseFromDef<
  typeof GetReviewOccasionsUcDef,
  PeerReviewDeps,
  undefined,
  Identified
> {
  constructor(deps: PeerReviewDeps, module: typeof PeerReviewModuleDef) {
    super(GetReviewOccasionsUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute({ campaignIds }: Input) {
    const found = await this.resolve.campaigns.findByIds(campaignIds);
    return ok({
      occasions: found.map((ar) => {
        const state = ar.view();
        return {
          campaignId: state.uuid,
          context: state.context,
          scopeId: state.scopeId,
          subjectId: state.subjectId,
          subjectOutcome: state.payload.subjectOutcome,
          mentorId: state.payload.mentorId,
          openedAt: state.createdAt,
        };
      }),
    });
  }
}
