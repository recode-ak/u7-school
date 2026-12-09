import type { ReadonlyAr } from 'dmg-core';
import type { ReviewAr } from './review.ar';
import type { ReviewSnapshot, UserReviewStats } from './review.types';

type ReviewView = ReturnType<ReadonlyAr<ReviewAr>['view']>;

/**
 * DQS: отзывы об одном человеке (набор агрегатов Review) — снимки для рендера
 * и счётчики профиля. Набор выбирает вызывающий (репозиторий по адресату).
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

  /** Новые наверху: `createdAt` ↓, затем `uuid` ↓. */
  snapshots(): ReviewSnapshot[] {
    return this.reviews
      .map((r) => r.view())
      .sort((a, b) => b.createdAt - a.createdAt || b.uuid.localeCompare(a.uuid))
      .map(ReviewsAboutDqs.snapshotOf);
  }

  /** `streams` — различные `scopeId`: отзывы ментору и студенту одного потока — один поток. */
  stats(): UserReviewStats {
    const views = this.reviews.map((r) => r.view());
    return {
      received: views.length,
      streams: new Set(views.map((r) => r.scopeId)).size,
    };
  }
}
