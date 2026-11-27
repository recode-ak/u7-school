import type { ContentSnapshot } from '@u7-scl/domain/course/contract';
import type { LessonRowData, PlaceData, ProjectRowData } from './catalog.types';

/** Проект снимка и урок внутри него — для крошки и названия. */
type SnapshotProject = ContentSnapshot[number];
type SnapshotLesson = SnapshotProject['lessons'][number];

/** Проект снимка с позицией в модуле и соседями. */
export type ProjectAt = {
  readonly project: SnapshotProject;
  readonly place: PlaceData;
};

/** Урок проекта с позицией в проекте и соседями. */
export type LessonAt = {
  readonly project: SnapshotProject;
  readonly lesson: SnapshotLesson;
  readonly place: PlaceData;
};

/**
 * Снимок модуля для карточек проекта и урока: проекты и уроки с позицией в
 * списке родителя и соседями. Порядок — порядок снимка; число детей
 * считается по следующему уровню (уроки проекта, шаги урока).
 */
export class ModuleSnapshot {
  private constructor(private readonly projects: ContentSnapshot) {}

  static of(snapshot: ContentSnapshot): ModuleSnapshot {
    return new ModuleSnapshot(snapshot);
  }

  /** Строки проектов модуля: детей считают по урокам. */
  get projectRows(): ProjectRowData[] {
    return this.projects.map((project) => ({
      title: project.projectTitle,
      childCount: project.lessons.length,
      projectId: project.projectId,
    }));
  }

  /** Проект снимка; проекта в модуле нет — `undefined`. */
  project(projectId: string): ProjectAt | undefined {
    const index = this.projects.findIndex(
      (project) => project.projectId === projectId,
    );
    const project = this.projects[index];
    return project === undefined
      ? undefined
      : {
          project,
          place: ModuleSnapshot.placeOf(
            this.projects.map((item) => item.projectId),
            index,
          ),
        };
  }

  /** Строки уроков проекта: детей считают по шагам. */
  lessonsOf(project: SnapshotProject): LessonRowData[] {
    return project.lessons.map((lesson) => ({
      title: lesson.lessonTitle,
      childCount: lesson.stepIds.length,
      lessonId: lesson.lessonId,
    }));
  }

  /** Урок проекта; урока в проекте нет — `undefined`. */
  lesson(projectId: string, lessonId: string): LessonAt | undefined {
    const at = this.project(projectId);
    if (at === undefined) return undefined;
    const lessons = at.project.lessons;
    const index = lessons.findIndex((item) => item.lessonId === lessonId);
    const lesson = lessons[index];
    return lesson === undefined
      ? undefined
      : {
          project: at.project,
          lesson,
          place: ModuleSnapshot.placeOf(
            lessons.map((item) => item.lessonId),
            index,
          ),
        };
  }

  private static placeOf(ids: readonly string[], index: number): PlaceData {
    const prev = ids[index - 1];
    const next = ids[index + 1];
    return {
      position: { index, total: ids.length },
      ...(prev === undefined ? {} : { prevId: prev }),
      ...(next === undefined ? {} : { nextId: next }),
    };
  }
}
