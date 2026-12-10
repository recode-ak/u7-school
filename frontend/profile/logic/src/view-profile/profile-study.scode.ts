import {
  GetUserStudyUcDef,
  type UserStudyRow,
  type UserStudySummary,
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

type Screen = typeof ProfileStudyScreenDef;
type Row = NonNullable<DataOf<Screen>['row']>;

/**
 * Код окна «Студенчество»: одно обязательное чтение `getUserStudy` по
 * `userId` адреса — отказ — отказ экрана. Остальные достижения человека
 * (`ProfileAchievements`) дают кнопки других окон. Карточка — участие номер
 * `page` в порядке домена (за концом — последнее), без процентов и
 * идентификаторов; у ушедшего конца участия нет — дата ухода не хранится.
 * Итоги домена — на первой карточке, поле без данных не отдаётся.
 *
 * @see ./profile-study.scode.test.ts
 */
export class ProfileStudyScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    prev: {
      done: ({ params, data }) =>
        ProfileStudyScreenDef.at({
          userId: params.userId,
          page: data.index - 1,
        }),
    },
    next: {
      done: ({ params, data }) =>
        ProfileStudyScreenDef.at({
          userId: params.userId,
          page: data.index + 1,
        }),
    },
    mentoring: {
      done: ({ params }) =>
        ProfileMentoringScreenDef.at({ userId: params.userId, page: 0 }),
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
    ...ProfileWindows.switches('student'),
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    const [study, others] = await Promise.all([
      read(GetUserStudyUcDef, { userId: params.userId }),
      ProfileAchievements.load(read, params.userId, 'student'),
    ]);
    if (!study.ok) return study;

    const { streams, summary } = study.value;
    const {
      rows: [row],
      page: index,
    } = PageWindow.of(streams, params.page, 1);
    return ok({
      ...(others.kinds.length === 0 ? {} : { otherAchievements: others.kinds }),
      ...(row === undefined ? {} : { row: ProfileStudyScreenCode.rowOf(row) }),
      index,
      total: streams.length,
      ...(summary === undefined || index > 0
        ? {}
        : ProfileStudyScreenCode.totalsOf(summary)),
    });
  }

  /** Строка участия: исход, даты, шаги и время; процента и идентификаторов нет. */
  private static rowOf(row: UserStudyRow): Row {
    return {
      ...(row.title === undefined ? {} : { title: row.title }),
      status: row.status,
      ...(row.cause === undefined ? {} : { cause: row.cause }),
      enrolledAt: row.enrolledAt,
      ...(row.endedAt === undefined || row.status === 'abandoned'
        ? {}
        : { endedAt: row.endedAt }),
      ...(row.steps === undefined
        ? {}
        : {
            steps: { completed: row.steps.completed, total: row.steps.total },
          }),
      ...(row.studyMs === undefined ? {} : { studyMs: row.studyMs }),
    };
  }

  /** Итоги домена без пустых полей. */
  private static totalsOf(
    summary: UserStudySummary,
  ): Omit<DataOf<Screen>, 'row' | 'index' | 'total'> {
    return {
      since: summary.since,
      ...(summary.lastStudyAt === undefined
        ? {}
        : { lastStudyAt: summary.lastStudyAt }),
      ...(summary.studyDays === undefined
        ? {}
        : { studyDays: summary.studyDays }),
      ...(summary.rhythm === undefined ? {} : { rhythm: summary.rhythm }),
    };
  }
}
