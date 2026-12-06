import {
  GetStreamProgressUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
  StreamErrors,
  type StreamProgressRow,
  StudentErrors,
} from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  CardGuard,
  ListPlace,
  ProgramTitle,
  StudyRecordStates,
  StudyStatus,
  Visible,
} from '@u7-scl/fe-app';
import {
  StreamCardScreenDef,
  StreamCompareScreenDef,
  StreamStudentsScreenDef,
  StudentHistoryScreenDef,
  StudentOutcomeScreenDef,
  StudyProgressScreenDef,
} from '@u7-scl/ui';
import { type DomainError, err, ok, type Result } from 'dmg-core';
import {
  type ActionSteps,
  type AvailabilityFns,
  type DataOf,
  type LoadContext,
  ScreenCode,
  type Transition,
} from 'dmg-ui';
import { StandingMarks } from '../shared/standing-marks';

type Screen = typeof StreamStudentsScreenDef;
type Data = DataOf<Screen>;
type Read = LoadContext<Screen>['read'];

/** Имя в карточке, когда профиля нет или он не прочитан. */
const NO_NAME = 'Студент';

/**
 * Код карточки «Студенты потока»: метрики потока и один студент. Порядок,
 * положение и сводка — из одного чтения `GetStreamProgressUcDef`, экран их не
 * пересчитывает и не сортирует (DOM-18). Листание — по записи студента в
 * адресе, а не по номеру: состав меняется, студент остаётся на месте, место в
 * списке считается при открытии. Выбывшие скрыты, пока в адресе нет
 * `showLeft`, но студент из адреса показан всегда. Прогресс читается у одного
 * студента — текущего, и только если запись есть среди записей потока: адрес
 * — недоверенные данные. «Итог» нужен признак `canManage` потока и невыбывший
 * студент.
 *
 * @see ./stream-students.scode.test.ts
 */
export class StreamStudentsScreenCode extends ScreenCode<Screen> {
  override readonly actions: Partial<ActionSteps<Screen>> = {
    prev: {
      done: ({ params, data }) =>
        this.cardOf(
          params.streamId,
          CardGuard.neighbor(data.place?.prevId, 'streamStudents'),
          params.showLeft === true,
        ),
    },
    next: {
      done: ({ params, data }) =>
        this.cardOf(
          params.streamId,
          CardGuard.neighbor(data.place?.nextId, 'streamStudents'),
          params.showLeft === true,
        ),
    },
    progress: {
      done: ({ data }) =>
        StudyProgressScreenDef.at({
          studentId: this.shown(data).studentId,
        }),
    },
    result: {
      done: ({ params, data }) =>
        StudentOutcomeScreenDef.at({
          streamId: params.streamId,
          studentId: this.shown(data).studentId,
          ...(data.place?.nextId === undefined
            ? {}
            : { nextStudentId: data.place.nextId }),
        }),
    },
    history: {
      done: ({ params, data }) =>
        StudentHistoryScreenDef.at({
          streamId: params.streamId,
          studentId: this.shown(data).studentId,
        }),
    },
    compare: {
      done: ({ params }) =>
        StreamCompareScreenDef.at({
          streamId: params.streamId,
          ...(params.showLeft === true ? { showLeft: true } : {}),
        }),
    },
    showLeft: {
      done: ({ params, data }) =>
        this.cardOf(params.streamId, data.student?.studentId, true),
    },
    hideLeft: {
      // Выбывший без фильтра на карточке не остаётся: канонический адрес — первый из остальных.
      done: ({ params, data }) =>
        this.cardOf(
          params.streamId,
          data.student?.state === 'left' ? undefined : data.student?.studentId,
          false,
        ),
    },
    toStream: {
      done: ({ params }) =>
        StreamCardScreenDef.at({ streamId: params.streamId }),
    },
  };

  override readonly availability: Partial<AvailabilityFns<Screen>> = {
    prev: ({ data }) => Visible.when(data.place?.prevId !== undefined),
    next: ({ data }) => Visible.when(data.place?.nextId !== undefined),
    progress: ({ data }) => Visible.when(data.student !== undefined),
    result: ({ data }) =>
      Visible.when(
        data.student !== undefined &&
          data.canManage &&
          data.student.state !== 'left',
      ),
    history: ({ data }) => Visible.when(data.student !== undefined),
    compare: ({ data }) => Visible.when(data.student !== undefined),
    showLeft: ({ params, data }) =>
      Visible.when(data.summary.left > 0 && params.showLeft !== true),
    hideLeft: ({ params, data }) =>
      Visible.when(data.summary.left > 0 && params.showLeft === true),
  };

  override async load({
    params,
    read,
  }: LoadContext<Screen>): Promise<Result<Data, DomainError>> {
    const stream = await read(GetStreamUcDef, { streamId: params.streamId });
    if (!stream.ok) return stream;
    const progress = await read(GetStreamProgressUcDef, {
      streamId: params.streamId,
    });
    if (!progress.ok) return progress;

    const header = {
      streamTitle: stream.value.title,
      summary: progress.value.summary,
      canManage: stream.value.canManage,
    };
    const rows = progress.value.students;
    const list = this.listOf(rows, params.studentId, params.showLeft === true);
    if (params.studentId !== undefined && list.index < 0) {
      return err(StudentErrors.NOT_FOUND.make());
    }
    const current = list.rows[list.index];
    if (current === undefined) return ok(header);

    const student = await this.studentOf(read, params.streamId, current);
    if (!student.ok) return student;
    return ok({
      ...header,
      student: student.value,
      place: ListPlace.of(
        list.rows.map((row) => row.studentId),
        list.index,
      ),
    });
  }

  /**
   * Показанный список и место текущего студента в нём. Студент из адреса
   * остаётся в списке на своём месте порядка домена, даже если скрыт
   * фильтром; без студента в адресе текущий — первый показанный. Студента из
   * адреса нет среди записей потока — индекс `-1`.
   */
  private listOf(
    rows: readonly StreamProgressRow[],
    studentId: string | undefined,
    showLeft: boolean,
  ): { readonly rows: readonly StreamProgressRow[]; readonly index: number } {
    const shown = rows.filter(
      (row) =>
        showLeft || row.standing !== 'left' || row.studentId === studentId,
    );
    return {
      rows: shown,
      index:
        studentId === undefined
          ? shown.length > 0
            ? 0
            : -1
          : shown.findIndex((row) => row.studentId === studentId),
    };
  }

  /** Блок текущего студента: одно чтение прогресса и одно — имени. */
  private async studentOf(
    read: Read,
    streamId: string,
    row: StreamProgressRow,
  ): Promise<Result<NonNullable<Data['student']>, DomainError>> {
    const progress = await read(GetStudentProgressUcDef, {
      studentId: row.studentId,
    });
    if (!progress.ok) return progress;
    const calc = progress.value.progress;
    if (calc === undefined) {
      return err(StreamErrors.NOT_FOUND.make({ streamId }));
    }
    const record = progress.value.student;
    const card = calc.card;
    const state = StudyRecordStates.of(record, calc.awaitsOutcome);
    const name = await this.nameOf(read, row.userId);
    const project = card.currentProject;
    return ok({
      studentId: row.studentId,
      name,
      mark: StandingMarks.mark(row.standing),
      state,
      ...StudyStatus.of(state, card),
      signs: record.outcome.signs,
      module: { completed: calc.module.completed, total: calc.module.total },
      projects: {
        completed: calc.projects.completed,
        total: calc.projects.total,
      },
      ...(project === undefined
        ? {}
        : {
            currentProject: {
              title: ProgramTitle.clean(project.title),
              completed: project.progress.completed,
              total: project.progress.total,
            },
          }),
      ...(card.currentLesson === undefined
        ? {}
        : {
            currentLesson: {
              title: ProgramTitle.clean(card.currentLesson.title),
            },
          }),
      ...(row.medianTimeMinutes === undefined
        ? {}
        : { medianMinutes: row.medianTimeMinutes }),
      ...(row.dominantCategory === undefined
        ? {}
        : {
            category: {
              emoji: row.dominantCategory.emoji,
              name: row.dominantCategory.name,
            },
          }),
    });
  }

  /** Имя студента; чтение отказало или профиля нет — «Студент» (ERR-07). */
  private async nameOf(read: Read, userId: string): Promise<string> {
    const users = await read(GetUsersByIdsUcDef, { userIds: [userId] });
    if (!users.ok) return NO_NAME;
    return users.value.find((user) => user.uuid === userId)?.name ?? NO_NAME;
  }

  /** Показанный студент: действия карточки без него скрыты, вызов без студента — дефект кода. */
  private shown(data: Data): NonNullable<Data['student']> {
    return CardGuard.required(data.student, 'streamStudents', 'студента');
  }

  private cardOf(
    streamId: string,
    studentId: string | undefined,
    showLeft: boolean,
  ): Transition {
    return StreamStudentsScreenDef.at({
      streamId,
      ...(studentId === undefined ? {} : { studentId }),
      ...(showLeft ? { showLeft } : {}),
    });
  }
}
