import {
  GetStreamUcDef,
  GetStudentHistoryUcDef,
  GetStudentProgressUcDef,
  type StepHistoryEntry,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import { PageWindow } from '@u7-scl/fe-app';
import { StudentHistoryScreenDef, StudyProgressScreenDef } from '@u7-scl/ui';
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
import { StepPlace } from './step-place';

type Screen = typeof StudentHistoryScreenDef;
type Row = DataOf<Screen>['steps'][number];

/** Шагов на странице истории. */
const PAGE_SIZE = 10;

/**
 * Код экрана «История шагов»: публичный, права не нужны. Шаги отдаёт домен по
 * возрастанию выдачи (`GetStudentHistoryUcDef`, он же отвергает запись чужого
 * потока), экран показывает их свежими сверху и режет на страницы; числа и
 * даты не пересчитываются (DOM-18), оформляет их представление. Название
 * потока — `GetStreamUcDef`, имя студента — по записи из прогресса: имя —
 * украшение, отказ его чтения экран не закрывает. Номер страницы за концом —
 * последняя страница.
 *
 * @see ./student-history.scode.test.ts
 */
export class StudentHistoryScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    prev: { done: ({ params, data }) => this.pageAt(params, data.page - 1) },
    next: { done: ({ params, data }) => this.pageAt(params, data.page + 1) },
    toStudent: {
      done: ({ params }) =>
        StudyProgressScreenDef.at({ studentId: params.studentId }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    prev: ({ data }) =>
      PageWindow.hasPrev(data.page)
        ? Availability.yes()
        : Availability.hidden(),
    next: ({ data }) =>
      PageWindow.hasNext(data.page, data.pages)
        ? Availability.yes()
        : Availability.hidden(),
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<DataOf<Screen>, DomainError>> {
    const history = await read(GetStudentHistoryUcDef, {
      streamId: params.streamId,
      studentId: params.studentId,
    });
    if (!history.ok) return history;
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const studentName = await this.nameOf(read, params.studentId);

    const newestFirst = [...history.value].reverse();
    const { rows, page, pages } = PageWindow.of(
      newestFirst,
      params.page,
      PAGE_SIZE,
    );
    return ok({
      streamTitle: stream.value.title,
      ...(studentName === undefined ? {} : { studentName }),
      steps: rows.map((entry) => this.rowOf(entry)),
      page,
      pages,
    });
  }

  /** Имя студента записи; запись или профиль не прочитались — `undefined` (ERR-07). */
  private async nameOf(
    read: LoadContext<Screen>['read'],
    studentId: string,
  ): Promise<string | undefined> {
    const progress = await read(GetStudentProgressUcDef, { studentId });
    if (!progress.ok) return undefined;
    const userId = progress.value.student.userId;
    const users = await read(GetUsersByIdsUcDef, { userIds: [userId] });
    if (!users.ok) return undefined;
    return users.value.find((user) => user.uuid === userId)?.name;
  }

  private rowOf(entry: StepHistoryEntry): Row {
    const place = StepPlace.of(entry.position);
    return {
      ...(place === undefined ? {} : { place }),
      issuedAt: entry.issuedAt,
      ...(entry.completedAt === undefined
        ? {}
        : { completedAt: entry.completedAt }),
      ...(entry.studyMs === undefined ? {} : { studyMs: entry.studyMs }),
      credited: entry.credited,
    };
  }

  private pageAt(
    params: LoadContext<Screen>['params'],
    page: number,
  ): Transition {
    return StudentHistoryScreenDef.at({
      streamId: params.streamId,
      studentId: params.studentId,
      ...(page > 0 ? { page } : {}),
    });
  }
}
