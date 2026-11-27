import {
  ListScopeReviewsUcDef,
  type ReviewDirection,
  type ReviewSnapshot,
} from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { ScopeReviewsScreenDef } from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';

type Screen = typeof ScopeReviewsScreenDef;
type Group = DataOf<Screen>['groups'][number];
type Side = Group['role'];

/** Отзыв в раскладке: адресат группы UC и сам снимок. */
type Placed = {
  readonly groupIndex: number;
  readonly recipientId: string;
  readonly review: ReviewSnapshot;
};

/** Роли «кто о ком» из направления отзыва. */
const SIDES: Readonly<
  Record<ReviewDirection, { recipient: Side; author: Side }>
> = {
  student_mentor: { recipient: 'mentor', author: 'student' },
  mentor_student: { recipient: 'student', author: 'mentor' },
  student_student: { recipient: 'student', author: 'student' },
};

/**
 * Код отзывов потока: страницы целыми отзывами по бюджету текста и числу
 * отзывов, внутри страницы — группы по адресатам в порядке выхода UC. Имена
 * читаются одним запросом только по людям страницы. Листание — свой адрес от
 * фактической страницы, возврат — выход `toStream`.
 */
export class ScopeReviewsScreenCode extends ScreenCode<Screen> {
  /** Бюджет суммарной длины текстов страницы: доза чтения, не лимит мессенджера. */
  static readonly PAGE_TEXT_BUDGET = 2800;
  /** Предел числа отзывов на странице. */
  static readonly PAGE_MAX_REVIEWS = 8;

  override readonly actions: Partial<ActionSteps<Screen>> = {
    prev: {
      done: ({ params, data }) =>
        ScopeReviewsScreenDef.at({
          streamId: params.streamId,
          page: data.page - 1,
        }),
    },
    next: {
      done: ({ params, data }) =>
        ScopeReviewsScreenDef.at({
          streamId: params.streamId,
          page: data.page + 1,
        }),
    },
    toStream: {
      done: ({ params }) =>
        ScopeReviewsScreenDef.exits.toStream.with({
          streamId: params.streamId,
        }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    prev: ({ data }) =>
      data.page > 0 ? Availability.yes() : Availability.hidden(),
    next: ({ data }) =>
      data.page < data.pages - 1 ? Availability.yes() : Availability.hidden(),
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const listed = await read(ListScopeReviewsUcDef, {
      scopeIds: [params.streamId],
    });
    if (!listed.ok) return listed;

    const pages = ScopeReviewsScreenCode.paginate(
      listed.value.recipients.flatMap((group, groupIndex) =>
        group.reviews.map((review) => ({
          groupIndex,
          recipientId: group.recipientId,
          review,
        })),
      ),
    );
    // Номер за концом — последняя страница; фактический — в данных.
    const page = Math.min(params.page, pages.length - 1);
    const shown = pages[page] ?? [];

    const names = new Map<string, string>();
    if (shown.length > 0) {
      const userIds = [
        ...new Set(
          shown.flatMap((item) => [item.recipientId, item.review.authorId]),
        ),
      ];
      const users = await read(GetUsersByIdsUcDef, { userIds });
      if (!users.ok) return users;
      for (const user of users.value) names.set(user.uuid, user.name);
    }

    return ok({
      title: stream.value.title,
      page,
      pages: pages.length,
      groups: ScopeReviewsScreenCode.groupsOf(shown, names),
    });
  }

  /** Жадная нарезка: пустой список — одна пустая страница. */
  private static paginate(items: readonly Placed[]): Placed[][] {
    const pages: Placed[][] = [[]];
    let length = 0;
    for (const item of items) {
      const current = pages[pages.length - 1] as Placed[];
      const size = item.review.text.length;
      if (
        current.length > 0 &&
        (current.length >= ScopeReviewsScreenCode.PAGE_MAX_REVIEWS ||
          length + size > ScopeReviewsScreenCode.PAGE_TEXT_BUDGET)
      ) {
        pages.push([item]);
        length = size;
      } else {
        current.push(item);
        length += size;
      }
    }
    return pages;
  }

  /** Отзывы страницы — группами по адресатам, шапка группы одна. */
  private static groupsOf(
    shown: readonly Placed[],
    names: ReadonlyMap<string, string>,
  ): Group[] {
    const groups: Group[] = [];
    let lastIndex = -1;
    for (const item of shown) {
      const sides = SIDES[item.review.direction];
      if (item.groupIndex !== lastIndex) {
        const name = names.get(item.recipientId);
        groups.push({
          ...(name === undefined ? {} : { name }),
          role: sides.recipient,
          reviews: [],
        });
        lastIndex = item.groupIndex;
      }
      const author = names.get(item.review.authorId);
      groups[groups.length - 1]?.reviews.push({
        ...(author === undefined ? {} : { author }),
        authorRole: sides.author,
        ...(item.review.authorOutcome === undefined
          ? {}
          : { authorOutcome: item.review.authorOutcome }),
        text: item.review.text,
      });
    }
    return groups;
  }
}
