import {
  GetUserReviewStatsUcDef,
  type PeerReviewModuleDef,
  ReviewsAboutDqs,
} from '@u7-scl/domain/peer-review';
import { type Identified, ok } from 'dmg-core';
import { type ParsedInputOf, UseCaseFromDef } from 'dmg-core/app';
import type { PeerReviewDeps } from '../../peer-review.module';

type Input = ParsedInputOf<typeof GetUserReviewStatsUcDef>;

/** Счётчики отзывов о человеке из входа: все потоки, без фильтра; сборка — `ReviewsAboutDqs`. */
export class GetUserReviewStatsUc extends UseCaseFromDef<
  typeof GetUserReviewStatsUcDef,
  PeerReviewDeps,
  undefined,
  Identified
> {
  constructor(deps: PeerReviewDeps, module: typeof PeerReviewModuleDef) {
    super(GetUserReviewStatsUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute({ userId }: Input) {
    const found = await this.resolve.reviews.findByRecipient(userId);
    return ok(new ReviewsAboutDqs(found).stats());
  }
}
