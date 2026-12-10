import type { ReadonlyAr } from 'dmg-core';
import type { ReviewAr } from './review.ar';
import { RECIPIENT_ROLE } from './review.constants';
import type { ReviewSnapshot, ReviewsAboutFilter } from './review.types';

type ReviewView = ReturnType<ReadonlyAr<ReviewAr>['view']>;

/**
 * DQS: отзывы об одном человеке (набор агрегатов Review) — снимки для рендера. Набор выбирает вызывающий (репозиторий по адресату).
 */
export class ReviewsAboutDqs {
  constructor(private readonly reviews: readonly ReadonlyAr<ReviewAr>[]) {}

  /** Единая сборка снимка отзыва; порядок списка определяет вызывающий. */
  static snapshotOf(r: ReviewView): ReviewSnapshot {
    return {
      reviewId: r.uuid,
      scopeId: r.scopeId,
      campaignId: r.campaignId,
      authorId: r.authorId,
      direction: r.direction,
      ...(r.authorOutcome ? { authorOutcome: r.authorOutcome } : {}),
      text: r.text,
      createdAt: r.createdAt,
    };
  }

  /**
   * Новые наверху: `createdAt` ↓, затем `uuid` ↓. Фильтры — по «и»: поток и
   * роль адресата (`RECIPIENT_ROLE`); без них — все отзывы.
   */
  snapshots(filter: ReviewsAboutFilter = {}): ReviewSnapshot[] {
    return this.reviews
      .map((r) => r.view())
      .filter(
        (r) =>
          (filter.scopeId === undefined || r.scopeId === filter.scopeId) &&
          (filter.role === undefined ||
            RECIPIENT_ROLE[r.direction] === filter.role),
      )
      .sort((a, b) => b.createdAt - a.createdAt || b.uuid.localeCompare(a.uuid))
      .map(ReviewsAboutDqs.snapshotOf);
  }
}
