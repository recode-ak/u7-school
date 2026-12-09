import { ListReviewsAboutUcDef } from '@u7-scl/domain/peer-review/contract';
import {
  GetUserMentoringUcDef,
  type UserMentoringRow,
} from '@u7-scl/domain/stream/contract';
import {
  MENTORING_ROWS_SHOWN,
  MENTORING_STATUSES,
  type ProfileMentoringScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import { type DataOf, type LoadContext, ScreenCode } from 'dmg-ui';

type Screen = typeof ProfileMentoringScreenDef;
type Data = DataOf<Screen>;
type Row = Data['streams']['rows'][number];

/**
 * Код окна «Менторство»: обязательное чтение `getUserMentoring` — ровно один
 * раз, отказ — отказ экрана; `listReviewsAbout` декоративно, из него берётся
 * только число отзывов студентов о человеке как о менторе. Идентичностей
 * студентов и идентификаторов потоков в данных нет. Конец периода — только
 * когда у каждого потока есть завершение.
 *
 * @see ./profile-mentoring.scode.test.ts
 */
export class ProfileMentoringScreenCode extends ScreenCode<Screen> {
  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<Data, DomainError>> {
    const userId = params.userId;
    const [mentoring, about] = await Promise.all([
      read(GetUserMentoringUcDef, { userId }),
      read(ListReviewsAboutUcDef, { userId }),
    ]);
    if (!mentoring.ok) return mentoring;

    const { streams, summary } = mentoring.value;
    const asMentor = about.ok
      ? about.value.reviews.filter(
          (review) => review.direction === 'student_mentor',
        ).length
      : 0;
    const since = ProfileMentoringScreenCode.since(streams);
    const until = ProfileMentoringScreenCode.until(streams);
    return ok({
      total: streams.length,
      byStatus: MENTORING_STATUSES.map((status) => ({
        status,
        count: streams.filter((stream) => stream.status === status).length,
      })).filter(({ count }) => count > 0),
      ...(since === undefined ? {} : { since }),
      ...(until === undefined ? {} : { until }),
      ...(summary === undefined ? {} : { people: summary.people }),
      outcomes: summary?.outcomes ?? [],
      streams: {
        rows: streams
          .slice(0, MENTORING_ROWS_SHOWN)
          .map(ProfileMentoringScreenCode.rowOf),
        more: Math.max(streams.length - MENTORING_ROWS_SHOWN, 0),
      },
      ...(asMentor === 0 ? {} : { reviewsAsMentor: asMentor }),
    });
  }

  /** Старт самого раннего потока; потоков нет — нет. */
  private static since(streams: readonly UserMentoringRow[]) {
    return streams.length === 0
      ? undefined
      : Math.min(...streams.map((stream) => stream.startDate));
  }

  /** Последнее завершение — когда завершены все потоки; иначе нет. */
  private static until(streams: readonly UserMentoringRow[]) {
    const finished = streams.flatMap((stream) =>
      stream.completedAt === undefined ? [] : [stream.completedAt],
    );
    return streams.length === 0 || finished.length < streams.length
      ? undefined
      : Math.max(...finished);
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
