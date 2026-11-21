import {
  ListScopeReviewsUcDef,
  type RecipientReviewsGroup,
  type ReviewSnapshot,
} from '@u7-scl/domain/peer-review/contract';
import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { SchoolFacts } from './school-facts.types';
import { SchoolHubScreenDef } from './school-hub.screen';
import { SchoolReviewsScreenDef } from './school-reviews.screen';

type Reviews = typeof SchoolReviewsScreenDef;
type ReviewsData = DataOf<Reviews>;

/** Отзыв о менторе: адресат группы и снимок отзыва. */
type MentorReview = {
  readonly mentorId: string;
  readonly review: ReviewSnapshot;
};

/** Отзывов нет: карточки нет, номер — первый. */
const EMPTY: ReviewsData = { index: 0, total: 0 };

/**
 * Код отзывов о школе: на каждой странице — потоки школы, отзывы
 * студентов о менторах в них и имена двух людей показанной карточки.
 * Отказ любого чтения — отказ экрана (своих `catches` нет).
 */
export class SchoolReviewsScreenCode extends ScreenCode<Reviews> {
  override readonly actions: Partial<ActionSteps<Reviews>> = {
    prev: {
      done: ({ data }) => SchoolReviewsScreenDef.at({ page: data.index - 1 }),
    },
    next: {
      done: ({ data }) => SchoolReviewsScreenDef.at({ page: data.index + 1 }),
    },
    hub: { done: () => SchoolHubScreenDef.at({}) },
  };

  override readonly availability: Partial<AvailabilityFns<Reviews>> = {
    prev: ({ data }) =>
      data.index > 0 ? Availability.yes() : Availability.hidden(),
    next: ({ data }) =>
      data.index < data.total - 1 ? Availability.yes() : Availability.hidden(),
  };

  constructor(private readonly facts: SchoolFacts) {
    super();
  }

  override async load({
    params,
    read,
  }: LoadContext<Reviews>): Promise<Result<ReviewsData, DomainError>> {
    const streams = await read(ListStreamsUcDef, { schoolId: this.facts.id });
    if (!streams.ok) return streams;
    if (streams.value.length === 0) return ok(EMPTY);

    const listed = await read(ListScopeReviewsUcDef, {
      scopeIds: streams.value.map((stream) => stream.uuid),
      filter: { direction: 'student_mentor' },
    });
    if (!listed.ok) return listed;
    const all = SchoolReviewsScreenCode.flatten(listed.value.recipients);
    // Номер больше последней — последняя карточка; `index` — фактический.
    const index = Math.min(params.page, all.length - 1);
    const shown = all[index];
    if (shown === undefined) return ok(EMPTY);

    const { mentorId, review } = shown;
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [...new Set([mentorId, review.authorId])],
    });
    if (!users.ok) return users;
    const names = new Map(users.value.map((user) => [user.uuid, user.name]));
    const mentor = names.get(mentorId);
    const author = names.get(review.authorId);
    const stream = streams.value.find((s) => s.uuid === review.scopeId)?.title;
    return ok({
      review: {
        ...(mentor === undefined ? {} : { mentor }),
        ...(author === undefined ? {} : { author }),
        ...(review.authorOutcome === undefined
          ? {}
          : { authorOutcome: review.authorOutcome }),
        ...(stream === undefined ? {} : { stream }),
        createdAt: review.createdAt,
        text: review.text,
      },
      index,
      total: all.length,
    });
  }

  /** Порядок карточек — как в выходе UC: группы по адресатам, внутри — по времени. */
  private static flatten(
    groups: readonly RecipientReviewsGroup[],
  ): MentorReview[] {
    return groups.flatMap((group) =>
      group.reviews.map((review) => ({ mentorId: group.recipientId, review })),
    );
  }
}
