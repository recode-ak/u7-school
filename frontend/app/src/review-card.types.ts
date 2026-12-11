import type { ReviewSnapshot } from '@u7-scl/domain/peer-review/contract';
import type { GetStreamMembersUcDef } from '@u7-scl/domain/stream/contract';
import type { OutputOf } from 'dmg-core';

/** Студент потока из `getStreamMembers` — для статуса одногруппника. */
export type StreamMember = NonNullable<
  OutputOf<typeof GetStreamMembersUcDef>
>['students'][number];

/** Поток повода: название и старт — из `getStream` или `listStreams`. */
export type OccasionStream = {
  readonly title: string;
  readonly startDate: number;
};

/** Отзыв в ленте: адресат из группы UC и сам снимок. */
export type PlacedReview = {
  readonly recipientId: string;
  readonly review: ReviewSnapshot;
};
