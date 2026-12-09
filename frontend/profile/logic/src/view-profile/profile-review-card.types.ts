import type { ReviewSnapshot } from '@u7-scl/domain/peer-review/contract';

/** Отзыв и тот, кому он адресован: адресат решает роль и статус на карточке. */
export type ProfileReviewInput = {
  readonly recipientId: string;
  readonly review: ReviewSnapshot;
};

/** Поток отзыва: название и старт — то, что читается из `getStream`. */
export type ProfileReviewStream = {
  readonly title: string;
  readonly startDate: number;
};
