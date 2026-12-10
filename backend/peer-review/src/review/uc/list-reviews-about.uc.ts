import {
  ListReviewsAboutUcDef,
  type PeerReviewModuleDef,
  ReviewsAboutDqs,
} from '@u7-scl/domain/peer-review';
import { type Identified, ok } from 'dmg-core';
import { type ParsedInputOf, UseCaseFromDef } from 'dmg-core/app';
import type { PeerReviewDeps } from '../../peer-review.module';

type Input = ParsedInputOf<typeof ListReviewsAboutUcDef>;

/** Отзывы о человеке из входа: фильтры потока и роли; сборка — `ReviewsAboutDqs`. */
export class ListReviewsAboutUc extends UseCaseFromDef<
  typeof ListReviewsAboutUcDef,
  PeerReviewDeps,
  undefined,
  Identified
> {
  constructor(deps: PeerReviewDeps, module: typeof PeerReviewModuleDef) {
    super(ListReviewsAboutUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute({ userId, scopeId, role }: Input) {
    const found = await this.resolve.reviews.findByRecipient(userId);
    return ok({
      reviews: new ReviewsAboutDqs(found).snapshots({ scopeId, role }),
    });
  }
}
