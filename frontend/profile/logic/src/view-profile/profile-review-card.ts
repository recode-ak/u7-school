import type {
  ReviewDirection,
  ReviewOccasions,
} from '@u7-scl/domain/peer-review/contract';
import type { ReviewCard } from '@u7-scl/ui';
import type {
  ProfileReviewInput,
  ProfileReviewStream,
} from './profile-review-card.types';

type Occasion = ReviewOccasions['occasions'][number];
type Side = ReviewCard['author']['role'];

/**
 * Карточка отзыва профиля: собирает общую `ReviewCard` из снимка отзыва,
 * повода, имён и потока. Статус известен без лишних чтений: у автора-студента
 * это исход в снимке, у адресата-студента — исход повода, и только когда
 * адресат — студент, по чьему итогу открыт повод. Чтений здесь нет: их делает
 * код экрана.
 *
 * @see ./profile-review-card.test.ts
 */
export class ProfileReviewCard {
  private static readonly SIDES: Readonly<
    Record<ReviewDirection, { author: Side; recipient: Side }>
  > = {
    student_mentor: { author: 'student', recipient: 'mentor' },
    mentor_student: { author: 'mentor', recipient: 'student' },
    student_student: { author: 'student', recipient: 'student' },
  };

  /** Люди, чьи имена нужны карточке: автор, адресат и ментор повода, без повторов. */
  readonly people: string[];

  private constructor(
    private readonly input: ProfileReviewInput,
    private readonly occasion: Occasion | undefined,
  ) {
    this.people = [
      ...new Set([
        input.review.authorId,
        input.recipientId,
        ...(occasion === undefined ? [] : [occasion.mentorId]),
      ]),
    ];
  }

  static of(
    input: ProfileReviewInput,
    occasion?: Occasion | undefined,
  ): ProfileReviewCard {
    return new ProfileReviewCard(input, occasion);
  }

  /** Карточка по именам людей и потоку; имя или поток не найдены — без них. */
  build(
    names: ReadonlyMap<string, string>,
    stream?: ProfileReviewStream,
  ): ReviewCard {
    const { review, recipientId } = this.input;
    const sides = ProfileReviewCard.SIDES[review.direction];
    const authorName = names.get(review.authorId);
    const recipientName = names.get(recipientId);
    const recipientStatus =
      sides.recipient === 'student' &&
      this.occasion !== undefined &&
      this.occasion.subjectId === recipientId
        ? this.occasion.subjectOutcome
        : undefined;
    return {
      ...(this.occasion === undefined
        ? {}
        : { occasion: this.occasionOf(this.occasion, names, stream) }),
      writtenAt: review.createdAt,
      author: {
        ...(authorName === undefined ? {} : { name: authorName }),
        role: sides.author,
        ...(sides.author === 'student' && review.authorOutcome !== undefined
          ? { status: review.authorOutcome }
          : {}),
      },
      recipient: {
        ...(recipientName === undefined ? {} : { name: recipientName }),
        role: sides.recipient,
        ...(recipientStatus === undefined ? {} : { status: recipientStatus }),
      },
      text: review.text,
    };
  }

  /** Шапка повода: начало учёбы — старт потока, если он не позже итога. */
  private occasionOf(
    occasion: Occasion,
    names: ReadonlyMap<string, string>,
    stream: ProfileReviewStream | undefined,
  ): NonNullable<ReviewCard['occasion']> {
    const mentor = names.get(occasion.mentorId);
    const startedBefore =
      stream !== undefined && stream.startDate <= occasion.openedAt;
    return {
      context: occasion.context,
      ...(stream === undefined ? {} : { stream: stream.title }),
      ...(mentor === undefined ? {} : { mentor }),
      ...(startedBefore ? { studiedFrom: stream.startDate } : {}),
      settledAt: occasion.openedAt,
    };
  }
}
