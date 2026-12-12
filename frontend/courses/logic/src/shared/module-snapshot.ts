import type {
  ContentSnapshot,
  StepsByLesson,
} from '@u7-scl/domain/course/contract';
import { ListPlace } from '@u7-scl/fe-app';
import type { LessonRowData, PlaceData, ProjectRowData } from '@u7-scl/ui';
import { CatalogTitle } from './catalog-title';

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
 * списке родителя и соседями. Порядок — порядок снимка; число детей считается
 * по следующему уровню: уроков проекта — по снимку, шагов урока — по видимым
 * шагам, которые вернуло чтение.
 */
export class ModuleSnapshot {
  private constructor(private readonly projects: ContentSnapshot) {}

  static of(snapshot: ContentSnapshot): ModuleSnapshot {
    return new ModuleSnapshot(snapshot);
  }

  /** Строки проектов модуля: детей считают по урокам. */
  get projectRows(): ProjectRowData[] {
    return this.projects.map((project, index) => {
      const number = index + 1;
      return {
        number,
        title: project.projectTitle,
        label: CatalogTitle.numbered(number, project.projectTitle),
        childCount: project.lessons.length,
        projectId: project.projectId,
      };
    });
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
          place: ListPlace.of(
            this.projects.map((item) => item.projectId),
            index,
          ),
        };
  }

  /** Уроки проекта с числом шагов из ответа `getStepsByLessons`. */
  lessonsOf(project: SnapshotProject, steps: StepsByLesson): LessonRowData[] {
    return project.lessons.map((lesson, index) => {
      const number = index + 1;
      return {
        number,
        title: lesson.lessonTitle,
        label: CatalogTitle.numbered(number, lesson.lessonTitle),
        childCount: steps[lesson.lessonId]?.length ?? 0,
        lessonId: lesson.lessonId,
      };
    });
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
          place: ListPlace.of(
            lessons.map((item) => item.lessonId),
            index,
          ),
        };
  }
}
