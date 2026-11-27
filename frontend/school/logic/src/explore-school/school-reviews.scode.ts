import {
  GetReviewOccasionsUcDef,
  ListScopeReviewsUcDef,
  type RecipientReviewsGroup,
  type ReviewSnapshot,
} from '@u7-scl/domain/peer-review/contract';
import { ListStreamsUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { SchoolReviewsScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import type { SchoolFacts } from '../school-facts.types';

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
 * студентов о менторах в них, повод и имена людей показанной карточки
 * (общая карточка `ReviewCard`, собирается своим кодом, D-UI-120).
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
    const occasions = await read(GetReviewOccasionsUcDef, {
      campaignIds: [review.campaignId],
    });
    if (!occasions.ok) return occasions;
    const occasion = occasions.value.occasions[0];
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [
        ...new Set([
          review.authorId,
          mentorId,
          ...(occasion === undefined ? [] : [occasion.subjectId]),
        ]),
      ],
    });
    if (!users.ok) return users;
    const names = new Map(users.value.map((user) => [user.uuid, user.name]));
    const mentor = names.get(mentorId);
    const author = names.get(review.authorId);
    const subject =
      occasion === undefined ? undefined : names.get(occasion.subjectId);
    const stream = streams.value.find((s) => s.uuid === review.scopeId)?.title;
    return ok({
      review: {
        ...(occasion === undefined
          ? {}
          : {
              occasion: {
                context: occasion.context,
                ...(subject === undefined ? {} : { subject }),
                subjectOutcome: occasion.subjectOutcome,
              },
            }),
        ...(stream === undefined ? {} : { stream }),
        writtenAt: review.createdAt,
        author: {
          ...(author === undefined ? {} : { name: author }),
          role: 'student',
          ...(review.authorOutcome === undefined
            ? {}
            : { status: review.authorOutcome }),
        },
        recipient: {
          ...(mentor === undefined ? {} : { name: mentor }),
          role: 'mentor',
        },
        text: review.text,
      },
      index,
      total: all.length,
    });
  }

  /** Порядок карточек — новые сверху по всем менторам (при равенстве — по id). */
  private static flatten(
    groups: readonly RecipientReviewsGroup[],
  ): MentorReview[] {
    return groups
      .flatMap((group) =>
        group.reviews.map((review) => ({
          mentorId: group.recipientId,
          review,
        })),
      )
      .sort(
        (a, b) =>
          b.review.createdAt - a.review.createdAt ||
          a.review.reviewId.localeCompare(b.review.reviewId),
      );
  }
}
