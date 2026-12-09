import {
  GetUserStudyUcDef,
  type UserStudyRow,
  type UserStudySummary,
} from '@u7-scl/domain/stream/contract';
import {
  ProfileAuthoringScreenDef,
  ProfileMentoringScreenDef,
  type ProfileStudyScreenDef,
  STUDY_WINDOW_ROWS_SHOWN,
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
type Row = DataOf<Screen>['rows'][number];

/**
 * Код окна «Учёба»: одно обязательное чтение `getUserStudy` по `userId`
 * адреса — отказ — отказ экрана. Остальные достижения человека
 * (`ProfileAchievements`) дают кнопки других окон. Строки идут в порядке
 * домена без процентов и идентификаторов; у ушедшего конца участия нет — дата ухода не хранится.
 * Итоги домена — как есть, поле без данных не отдаётся.
 *
 * @see ./profile-study.scode.test.ts
 */
export class ProfileStudyScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    mentoring: {
      done: ({ params }) =>
        ProfileMentoringScreenDef.at({ userId: params.userId }),
    },
    authoring: {
      done: ({ params }) =>
        ProfileAuthoringScreenDef.at({ userId: params.userId }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> =
    ProfileWindows.switches('student');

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
    return ok({
      ...(others.kinds.length === 0 ? {} : { otherAchievements: others.kinds }),
      rows: streams
        .slice(0, STUDY_WINDOW_ROWS_SHOWN)
        .map(ProfileStudyScreenCode.rowOf),
      more: Math.max(streams.length - STUDY_WINDOW_ROWS_SHOWN, 0),
      ...(summary === undefined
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
  ): Omit<DataOf<Screen>, 'rows' | 'more'> {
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
