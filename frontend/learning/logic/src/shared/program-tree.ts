import type { NavigationTree } from '@u7-scl/domain/stream/contract';
import type {
  ProgramCurrentStepData,
  ProgramStepProgressData,
} from '@u7-scl/ui';

/** Проект дерева прогресса. */
export type ProgramTreeProject = NavigationTree['projects'][number];

/** Урок проекта в дереве прогресса. */
export type ProgramTreeLesson = ProgramTreeProject['lessons'][number];

/** Шаг урока в дереве прогресса. */
export type ProgramTreeStep = ProgramTreeLesson['steps'][number];

/**
 * Дерево прогресса студента, сопоставленное со снимком по id на всех уровнях:
 * статусы и счётчики программы берутся отсюда, а не из места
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

  /**
   * Текущий шаг в порядке программы: первый со статусом `current`. Программа
   * пройдена или дерево пусто — `undefined`. Текущий шаг один по построению
   * дерева (DOM-18): домен выдаёт шаги по порядку.
   */
  current(): ProgramCurrentStepData | undefined {
    for (const project of this.tree.projects) {
      for (const lesson of project.lessons) {
        const step = lesson.steps.find((node) => node.status === 'current');
        if (step === undefined) continue;
        return {
          projectId: project.projectId,
          lessonId: lesson.lessonId,
          stepId: step.stepId,
        };
      }
    }
    return undefined;
  }

  /** Шаги проекта — сумма счётчиков его уроков; проекта нет — `undefined`. */
  projectSteps(projectId: string): ProgramStepProgressData | undefined {
    const project = this.project(projectId);
    if (project === undefined) return undefined;
    return project.lessons.reduce<ProgramStepProgressData>(
      (sum, lesson) => ({
        completed: sum.completed + lesson.completedSteps,
        total: sum.total + lesson.totalSteps,
      }),
      { completed: 0, total: 0 },
    );
  }
}
