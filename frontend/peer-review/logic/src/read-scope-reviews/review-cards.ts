import type {
  RecipientReviewsGroup,
  ReviewDirection,
  ReviewOccasions,
  ReviewSnapshot,
} from '@u7-scl/domain/peer-review/contract';
import type { GetStreamMembersUcDef } from '@u7-scl/domain/stream/contract';
import type { ReviewCard, ReviewPersonStatus } from '@u7-scl/ui';
import type { OutputOf } from 'dmg-core';

type Occasion = ReviewOccasions['occasions'][number];
/** Студент потока из `getStreamMembers`. */
export type StreamMember = NonNullable<
  OutputOf<typeof GetStreamMembersUcDef>
>['students'][number];
type Side = ReviewCard['author']['role'];

/** Отзыв в ленте: адресат из группы UC и сам снимок. */
export type PlacedReview = {
  readonly recipientId: string;
  readonly review: ReviewSnapshot;
};

/** Роли «кто о ком» из направления отзыва. */
const SIDES: Readonly<
  Record<ReviewDirection, { readonly recipient: Side; readonly author: Side }>
> = {
  student_mentor: { recipient: 'mentor', author: 'student' },
  mentor_student: { recipient: 'student', author: 'mentor' },
  student_student: { recipient: 'student', author: 'student' },
};

/** Статус студента в потоке → статус участника на карточке. */
const MEMBER_STATUSES: Readonly<
  Record<StreamMember['status'], ReviewPersonStatus>
> = {
  enrolled: 'never_started',
  active: 'studying',
  advanced: 'completed_passed',
  not_advanced: 'completed_not_passed',
  abandoned: 'dropped',
};

/**
 * Лента отзывов потока: порядок карточек и номер показа. Чтений не делает:
 * UC читает код экрана.
 */
export class ReviewFeed {
  private constructor(readonly items: readonly PlacedReview[]) {}

  /** Отзывы выхода UC — лентой по одному, новые сверху (при равенстве — по id). */
  static newestFirst(groups: readonly RecipientReviewsGroup[]): ReviewFeed {
    return new ReviewFeed(
      groups
        .flatMap((group) =>
          group.reviews.map((review) => ({
            recipientId: group.recipientId,
            review,
          })),
        )
        .sort(
          (a, b) =>
            b.review.createdAt - a.review.createdAt ||
            a.review.reviewId.localeCompare(b.review.reviewId),
        ),
    );
  }

  /** Номер показа: отзыв по id, иначе номер адреса, за концом — последний. */
  indexOf(page: number, reviewId?: string): number {
    const found =
      reviewId === undefined
        ? -1
        : this.items.findIndex((item) => item.review.reviewId === reviewId);
    return found >= 0 ? found : Math.min(page, this.items.length - 1);
  }
}

/**
 * Карточка одного отзыва: роли из направления, у автора-студента — снимок
 * исхода, у адресата-субъекта — исход кампании, у одногруппника — статус в
 * потоке сейчас (нужен состав потока, `needsMembers`).
 */
export class ReviewCardOf {
  constructor(
    private readonly placed: PlacedReview,
    private readonly occasion: Occasion | undefined,
  ) {}

  /** Адресат — одногруппник: его статус берётся из состава потока. */
  get needsMembers(): boolean {
    return (
      SIDES[this.placed.review.direction].recipient === 'student' &&
      this.placed.recipientId !== this.occasion?.subjectId
    );
  }

  /** Люди карточки для одного чтения имён: автор, адресат, субъект. */
  get people(): string[] {
    const ids = [this.placed.review.authorId, this.placed.recipientId];
    if (this.occasion !== undefined) ids.push(this.occasion.subjectId);
    return [...new Set(ids)];
  }

  build(
    names: ReadonlyMap<string, string>,
    members: readonly StreamMember[] = [],
  ): ReviewCard {
    const { review, recipientId } = this.placed;
    const sides = SIDES[review.direction];
    const subject =
      this.occasion === undefined
        ? undefined
        : names.get(this.occasion.subjectId);
    return {
      ...(this.occasion === undefined
        ? {}
        : {
            occasion: {
              context: this.occasion.context,
              ...(subject === undefined ? {} : { subject }),
              subjectOutcome: this.occasion.subjectOutcome,
            },
          }),
      writtenAt: review.createdAt,
      author: ReviewCardOf.person(
        names.get(review.authorId),
        sides.author,
        sides.author === 'student' ? review.authorOutcome : undefined,
      ),
      recipient: ReviewCardOf.person(
        names.get(recipientId),
        sides.recipient,
        sides.recipient === 'student'
          ? this.recipientStatus(members)
          : undefined,
      ),
      text: review.text,
    };
  }

  private recipientStatus(
    members: readonly StreamMember[],
  ): ReviewPersonStatus | undefined {
    if (this.placed.recipientId === this.occasion?.subjectId) {
      return this.occasion.subjectOutcome;
    }
    const member = members.find((m) => m.userId === this.placed.recipientId);
    if (member === undefined) return undefined;
    return member.neverStarted
      ? 'never_started'
      : MEMBER_STATUSES[member.status];
  }

  private static person(
    name: string | undefined,
    role: Side,
    status: ReviewPersonStatus | undefined,
  ): ReviewCard['author'] {
    return {
      ...(name === undefined ? {} : { name }),
      role,
      ...(status === undefined ? {} : { status }),
    };
  }
}
