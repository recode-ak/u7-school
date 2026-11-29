import type { ContentSnapshot } from '@u7-scl/domain/course/contract';
import {
  GetActiveStudentUcDef,
  GetStreamUcDef,
  GetStudentProgressUcDef,
  StreamErrors,
} from '@u7-scl/domain/stream/contract';
import { ListPlace } from '@u7-scl/fe-app';
import type { ProgramPlaceData } from '@u7-scl/ui';
import {
  type DomainError,
  err,
  type InputOf,
  type OutputOf,
  ok,
  type Result,
} from 'dmg-core';
import { ProgramTree } from './program-tree';

/** Чтения, на которых стоит программа: поток, живая запись и её дерево. */
type ProgramUcs =
  | typeof GetStreamUcDef
  | typeof GetActiveStudentUcDef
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

/** Что экран программы читает один раз: снимок, аудитория и дерево студента. */
export type ProgramSourceData = {
  readonly snapshot: ContentSnapshot;
  readonly audience: ProgramAudience;
  readonly tree?: ProgramTree;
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
 * Источник данных экранов программы (D-72): снимок потока, аудитория и дерево
 * прогресса — статусы и счётчики берутся из дерева, домен здесь не
 * пересчитывается (DOM-18). Ментор — по `canManage`, студент — по живой записи
 * в этом потоке, иначе гость; `getActiveStudent` читает запись самого актора
 * (политика «свой или админ»: чужой `userId` — отказ), а его отказ понижает
 * до гостя — права только уменьшаются. Отказ чтения закрывает экран, отказ
 * по записи без прогресса — тоже (ERR-07).
 *
 * @see conductor/tracks/streams-dmg-ui_20261127/slices/f3.md — П-3
 */
export class ProgramSource implements ProgramSourceData {
  private constructor(
    readonly snapshot: ContentSnapshot,
    readonly audience: ProgramAudience,
    readonly tree?: ProgramTree,
  ) {}

  /**
   * Читает поток, аудиторию и дерево прогресса. `subject` — тот, чьи запись и
   * права читаются; без него экран программы не открывается.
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
    const active = await read(GetActiveStudentUcDef, { userId: subject });
    const student = active.ok ? active.value.student : undefined;
    if (student === undefined || student.streamId !== streamId) {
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
        ProgramTree.of(progress.value.progress.tree),
      ),
    );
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
