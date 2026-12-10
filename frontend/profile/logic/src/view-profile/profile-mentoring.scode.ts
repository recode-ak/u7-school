import { ListReviewsAboutUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetUserMentoringUcDef,
  type UserMentoringRow,
} from '@u7-scl/domain/stream/contract';
import { PageWindow, Visible } from '@u7-scl/fe-app';
import {
  ProfileAuthoringScreenDef,
  ProfileMentoringScreenDef,
  ProfileStudyScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
} from 'dmg-ui';
import { ProfileAchievements } from './profile-achievements';
import { ProfileWindows } from './profile-windows';

type Screen = typeof ProfileMentoringScreenDef;
type Data = DataOf<Screen>;
type Row = NonNullable<Data['row']>;

/**
 * Код окна «Менторство»: обязательное чтение `getUserMentoring` — ровно один
 * раз, отказ — отказ экрана; `listReviewsAbout` декоративно, из него берётся
 * только число отзывов студентов о человеке как о менторе. Карточка — поток
 * номер `page` (за концом — последний); итоги за все потоки — на первой
 * карточке. Идентичностей студентов и идентификаторов потоков в данных нет.
 *
 * @see ./profile-mentoring.scode.test.ts
 */
export class ProfileMentoringScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    prev: {
      done: ({ params, data }) =>
        ProfileMentoringScreenDef.at({
          userId: params.userId,
          page: data.index - 1,
        }),
    },
    next: {
      done: ({ params, data }) =>
        ProfileMentoringScreenDef.at({
          userId: params.userId,
          page: data.index + 1,
        }),
    },
    study: {
      done: ({ params }) =>
        ProfileStudyScreenDef.at({ userId: params.userId, page: 0 }),
    },
    authoring: {
      done: ({ params }) =>
        ProfileAuthoringScreenDef.at({ userId: params.userId, page: 0 }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    prev: ({ data }) => Visible.when(PageWindow.hasPrev(data.index)),
    next: ({ data }) =>
      Visible.when(PageWindow.hasNext(data.index, data.total)),
    ...ProfileWindows.switches('mentor'),
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<Data, DomainError>> {
    const userId = params.userId;
    const [mentoring, about, others] = await Promise.all([
      read(GetUserMentoringUcDef, { userId }),
      read(ListReviewsAboutUcDef, { userId }),
      ProfileAchievements.load(read, userId, 'mentor'),
    ]);
    if (!mentoring.ok) return mentoring;

    const { streams, summary } = mentoring.value;
    const {
      rows: [row],
      page: index,
    } = PageWindow.of(streams, params.page, 1);
    const card = {
      ...(others.kinds.length === 0 ? {} : { otherAchievements: others.kinds }),
      ...(row === undefined
        ? {}
        : { row: ProfileMentoringScreenCode.rowOf(row) }),
      index,
      total: streams.length,
    };
    if (index > 0) return ok({ ...card, outcomes: [] });

    const asMentor = about.ok
      ? about.value.reviews.filter(
          (review) => review.direction === 'student_mentor',
        ).length
      : 0;
    return ok({
      ...card,
      ...(summary === undefined ? {} : { people: summary.people }),
      outcomes: summary?.outcomes ?? [],
      ...(asMentor === 0 ? {} : { reviewsAsMentor: asMentor }),
    });
  }

  /** Строка потока без идентификатора. */
  private static rowOf(row: UserMentoringRow): Row {
    return {
      title: row.title,
      status: row.status,
      startDate: row.startDate,
      ...(row.completedAt === undefined
        ? {}
        : { completedAt: row.completedAt }),
      students: row.students,
      outcomes: row.outcomes,
    };
  }
}
