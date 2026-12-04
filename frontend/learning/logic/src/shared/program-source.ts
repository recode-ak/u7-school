import type { ContentSnapshot } from '@u7-scl/domain/course/contract';
import {
  GetStreamUcDef,
  GetStudentInStreamUcDef,
  GetStudentProgressUcDef,
  StreamErrors,
} from '@u7-scl/domain/stream/contract';
import { ListPlace } from '@u7-scl/fe-app';
import type {
  ProgramCurrentStepData,
  ProgramNodeStatusData,
  ProgramPlaceData,
  ProgramStepProgressData,
} from '@u7-scl/ui';
import {
  type DomainError,
  err,
  type InputOf,
  type OutputOf,
  ok,
  type Result,
} from 'dmg-core';
import { ProgramTree } from './program-tree';

/** Чтения, на которых стоит программа: поток, запись студента и её дерево. */
type ProgramUcs =
  | typeof GetStreamUcDef
  | typeof GetStudentInStreamUcDef
  | typeof GetStudentProgressUcDef;

/** Чтение программы: те же query UC, что объявлены в `reads` каждого экрана. */
export type ProgramRead = <U extends ProgramUcs>(
  uc: U,
  input: InputOf<U>,
) => Promise<Result<OutputOf<U>, DomainError>>;

/** Проект снимка потока. */
export type ProgramSnapshotProject = ContentSnapshot[number];

/** Урок проекта в снимке потока. */
export type ProgramSnapshotLesson = ProgramSnapshotProject['lessons'][number];

/** Аудитория программы: ментор потока, его студент и все прочие. */
export type ProgramAudience = 'mentor' | 'student' | 'guest';

/** Запись студента в потоке: её ключ дерева прогресса и признак учёбы. */
export type ProgramStudent = {
  readonly uuid: string;
  readonly inProgress: boolean;
};

/**
 * Что экран программы читает один раз: снимок, аудитория, запись студента,
 * её дерево и прогресс по модулю.
 */
export type ProgramSourceData = {
  readonly snapshot: ContentSnapshot;
  readonly audience: ProgramAudience;
  readonly student?: ProgramStudent;
  readonly tree?: ProgramTree;
  readonly module?: ProgramStepProgressData;
};

/** Проект снимка с местом в модуле. */
export type ProgramProjectAt = {
  readonly project: ProgramSnapshotProject;
  readonly place: ProgramPlaceData;
};

/** Урок проекта с местом в проекте и местом самого проекта. */
export type ProgramLessonAt = {
  readonly project: ProgramSnapshotProject;
  readonly lesson: ProgramSnapshotLesson;
  readonly place: ProgramPlaceData;
  readonly projectPlace: ProgramPlaceData;
};

/** Шаг урока с местом в уроке и местами предков. */
export type ProgramStepAt = {
  readonly project: ProgramSnapshotProject;
  readonly lesson: ProgramSnapshotLesson;
  readonly stepId: string;
  readonly place: ProgramPlaceData;
  readonly lessonPlace: ProgramPlaceData;
  readonly projectPlace: ProgramPlaceData;
};

/**
 * Источник экранов программы (D-72): снимок, аудитория и дерево прогресса.
 * Ментор — по `canManage`, студент — своя запись любого статуса (Р3-2): у
 * `getStudentInStream` политика `allowAll`, во входе только `streamId`, в
 * ответе — запись актора; иначе гость. Статусы и счётчики — из дерева (DOM-18).
 */
export class ProgramSource implements ProgramSourceData {
  private constructor(
    readonly snapshot: ContentSnapshot,
    readonly audience: ProgramAudience,
    readonly student?: ProgramStudent,
    readonly tree?: ProgramTree,
    readonly module?: ProgramStepProgressData,
  ) {}

  /**
   * Читает поток, аудиторию, запись студента и дерево прогресса. `subject` —
   * тот, чьи запись и права читаются; без него экран программы не открывается.
   */
  static async read(
    read: ProgramRead,
    subject: string | undefined,
    streamId: string,
  ): Promise<Result<ProgramSource, DomainError>> {
    if (subject === undefined) {
      throw new Error('экран программы без субъекта');
    }
    const stream = await read(GetStreamUcDef, { streamId });
    if (!stream.ok) return stream;
    const snapshot = stream.value.contentSnapshot;
    if (stream.value.canManage) {
      return ok(new ProgramSource(snapshot, 'mentor'));
    }
    const own = await read(GetStudentInStreamUcDef, { streamId });
    if (!own.ok) return own;
    const student = own.value.student;
    if (student === undefined) {
      return ok(new ProgramSource(snapshot, 'guest'));
    }
    const progress = await read(GetStudentProgressUcDef, {
      studentId: student.uuid,
    });
    if (!progress.ok) return progress;
    if (progress.value.progress === undefined) {
      // Прогресс считается по снимку потока: без потока его нет — он и пропал.
      return err(StreamErrors.NOT_FOUND.make({ streamId }));
    }
    return ok(
      new ProgramSource(
        snapshot,
        'student',
        { uuid: student.uuid, inProgress: student.inProgress },
        ProgramTree.of(progress.value.progress.tree),
        {
          completed: progress.value.progress.module.completed,
          total: progress.value.progress.module.total,
        },
      ),
    );
  }

  /**
   * Строка «⏸ Остановился здесь»: шаг текущий по дереву, а запись уже не
   * учится — человек ушёл или запись закрыта. Живой записи признака нет.
   */
  stopped(status: ProgramNodeStatusData | undefined): boolean {
    return (
      status === 'current' &&
      this.student !== undefined &&
      !this.student.inProgress
    );
  }

  /**
   * Текущий шаг живой записи по дереву прогресса; запись закрыта, программа
   * пройдена или аудитория не студент — `undefined`.
   */
  currentStep(): ProgramCurrentStepData | undefined {
    return this.student?.inProgress === true ? this.tree?.current() : undefined;
  }

  /** Проект снимка и место в модуле; проекта нет — `undefined`. */
  project(projectId: string): ProgramProjectAt | undefined {
    const ids = this.snapshot.map((project) => project.projectId);
    const index = ids.indexOf(projectId);
    const project = this.snapshot[index];
    return project === undefined
      ? undefined
      : { project, place: ListPlace.of(ids, index) };
  }

  /** Урок проекта и место в проекте; урока нет — `undefined`. */
  lesson(projectId: string, lessonId: string): ProgramLessonAt | undefined {
    const at = this.project(projectId);
    if (at === undefined) return undefined;
    const ids = at.project.lessons.map((lesson) => lesson.lessonId);
    const index = ids.indexOf(lessonId);
    const lesson = at.project.lessons[index];
    return lesson === undefined
      ? undefined
      : {
          project: at.project,
          lesson,
          place: ListPlace.of(ids, index),
          projectPlace: at.place,
        };
  }

  /** Шаг урока и место в уроке; шага нет — `undefined`. */
  step(
    projectId: string,
    lessonId: string,
    stepId: string,
  ): ProgramStepAt | undefined {
    const at = this.lesson(projectId, lessonId);
    if (at === undefined) return undefined;
    const index = at.lesson.stepIds.indexOf(stepId);
    return index === -1
      ? undefined
      : {
          project: at.project,
          lesson: at.lesson,
          stepId,
          place: ListPlace.of(at.lesson.stepIds, index),
          lessonPlace: at.place,
          projectPlace: at.projectPlace,
        };
  }
}
