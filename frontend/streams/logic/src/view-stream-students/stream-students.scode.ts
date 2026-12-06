import {
  GetStreamProgressUcDef,
  GetStreamUcDef,
  type StreamProgressRow,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  StreamCardScreenDef,
  StreamStudentsScreenDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  Availability,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
  type Transition,
} from 'dmg-ui';
import { StandingMarks } from '../shared/standing-marks';
import { StudentRowLabel } from '../shared/student-row-label';

type Screen = typeof StreamStudentsScreenDef;

/** Строк на странице списка. */
const PAGE_SIZE = 20;

/**
 * Код списка студентов потока: порядок, положение, процент и сводка — из
 * одного чтения `GetStreamProgressUcDef`, экран их не пересчитывает и не
 * сортирует (DOM-18). Скрыты только выбывшие, и только пока в адресе нет
 * `showLeft`; страницы считаются по показанному списку, номер за концом —
 * последняя страница. Имена — одним чтением по пользователям показанной
 * страницы. Адрес записывает `page` и `showLeft`, только когда они не по
 * умолчанию; смена фильтра сбрасывает страницу.
 *
 * @see ./stream-students.scode.test.ts
 */
export class StreamStudentsScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    open: {
      done: ({ input }) =>
        StudyProgressScreenDef.at({ studentId: input.studentId }),
    },
    prev: {
      done: ({ params, data }) =>
        this.listAt(params.streamId, data.page - 1, params.showLeft === true),
    },
    next: {
      done: ({ params, data }) =>
        this.listAt(params.streamId, data.page + 1, params.showLeft === true),
    },
    showLeft: {
      done: ({ params }) => this.listAt(params.streamId, 0, true),
    },
    hideLeft: {
      done: ({ params }) => this.listAt(params.streamId, 0, false),
    },
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    open: ({ data }) =>
      data.students.length > 0 ? Availability.yes() : Availability.hidden(),
    prev: ({ data }) =>
      data.page > 0 ? Availability.yes() : Availability.hidden(),
    next: ({ data }) =>
      data.page < data.pages - 1 ? Availability.yes() : Availability.hidden(),
    showLeft: ({ params, data }) =>
      data.summary.left > 0 && params.showLeft !== true
        ? Availability.yes()
        : Availability.hidden(),
    hideLeft: ({ params, data }) =>
      data.summary.left > 0 && params.showLeft === true
        ? Availability.yes()
        : Availability.hidden(),
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const progress = await read(GetStreamProgressUcDef, {
      streamId: params.streamId,
    });
    if (!progress.ok) return progress;

    const shown =
      params.showLeft === true
        ? progress.value.students
        : progress.value.students.filter((row) => row.standing !== 'left');
    const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
    const page = Math.min(params.page ?? 0, pages - 1);
    const rows = shown.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

    const names = await this.namesOf(read, rows);

    return ok({
      streamTitle: stream.value.title,
      summary: progress.value.summary,
      students: rows.map((row) => ({
        studentId: row.studentId,
        label: StudentRowLabel.of(
          StandingMarks.mark(row.standing),
          names.get(row.userId),
          row.progress.percent,
        ),
      })),
      legend: StandingMarks.legend(rows.map((row) => row.standing)),
      page,
      pages,
    });
  }

  /** Имена показанной страницы одним чтением; страница пуста — чтения нет. */
  private async namesOf(
    read: LoadContext<Screen>['read'],
    rows: readonly StreamProgressRow[],
  ): Promise<ReadonlyMap<string, string>> {
    if (rows.length === 0) return new Map();
    const users = await read(GetUsersByIdsUcDef, {
      userIds: rows.map((row) => row.userId),
    });
    // Имя — украшение строки: отказ чтения не закрывает список, строка без имени (ERR-07).
    if (!users.ok) return new Map();
    return new Map(users.value.map((user) => [user.uuid, user.name]));
  }

  private listAt(
    streamId: string,
    page: number,
    showLeft: boolean,
  ): Transition {
    return StreamStudentsScreenDef.at({
      streamId,
      ...(page > 0 ? { page } : {}),
      ...(showLeft ? { showLeft } : {}),
    });
  }
}
