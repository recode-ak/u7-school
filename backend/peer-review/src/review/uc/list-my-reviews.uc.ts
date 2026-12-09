import {
  ListMyReviewsUcDef,
  type PeerReviewModuleDef,
  ReviewsAboutDqs,
} from '@u7-scl/domain/peer-review';
import { type Caller, type Identified, ok } from 'dmg-core';
import { type ParsedInputOf, UseCaseFromDef } from 'dmg-core/app';
import type { PeerReviewDeps } from '../../peer-review.module';

type Input = ParsedInputOf<typeof ListMyReviewsUcDef>;

/**
 * «Отзывы мне» (S08): адресат — субъект вызова. Фильтр отдаётся репозиторию;
 * порядок и снимки — `ReviewsAboutDqs`.
 */
export class ListMyReviewsUc extends UseCaseFromDef<
  typeof ListMyReviewsUcDef,
  PeerReviewDeps,
  undefined,
  Identified
> {
  constructor(deps: PeerReviewDeps, module: typeof PeerReviewModuleDef) {
    super(ListMyReviewsUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute(
    { filter }: Input,
    _: undefined,
    __: unknown,
    caller: Caller<Identified>,
  ) {
    const found = await this.resolve.reviews.findByRecipient(
      this.subject(caller).uuid,
      filter,
    );
    const reviews = new ReviewsAboutDqs(found).snapshots();
    return ok({ reviews });
  }
}
