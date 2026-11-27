import type { NavigationTree } from '@u7-scl/domain/stream/contract';

/** Проект дерева прогресса. */
export type ProgramTreeProject = NavigationTree['projects'][number];

/** Урок проекта в дереве прогресса. */
export type ProgramTreeLesson = ProgramTreeProject['lessons'][number];

/** Шаг урока в дереве прогресса. */
export type ProgramTreeStep = ProgramTreeLesson['steps'][number];

/**
 * Дерево прогресса студента, сопоставленное со снимком по id на всех уровнях
 * (приёмка П-4): статусы и счётчики программы берутся отсюда, а не из места
 * узла в списке. Не нашлось — `undefined`, а не ошибка: адрес мог устареть,
 * а снимок и дерево читаются двумя запросами.
 */
export class ProgramTree {
  private constructor(private readonly tree: NavigationTree) {}

  /** Дерево по ответу `getStudentProgress`. */
  static of(tree: NavigationTree): ProgramTree {
    return new ProgramTree(tree);
  }

  /** Проект по id. */
  project(projectId: string): ProgramTreeProject | undefined {
    return this.tree.projects.find(
      (project) => project.projectId === projectId,
    );
  }

  /** Урок по id внутри своего проекта. */
  lesson(projectId: string, lessonId: string): ProgramTreeLesson | undefined {
    return this.project(projectId)?.lessons.find(
      (lesson) => lesson.lessonId === lessonId,
    );
  }

  /** Шаг по id внутри своего урока. */
  step(
    projectId: string,
    lessonId: string,
    stepId: string,
  ): ProgramTreeStep | undefined {
    return this.lesson(projectId, lessonId)?.steps.find(
      (step) => step.stepId === stepId,
    );
  }
}
