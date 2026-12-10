import type { ContentSnapshot } from './content-snapshot';

/**
 * Снимок контента модуля как дерево проектов, уроков и шагов: правила чтения
 * снимка, общие для модулей-потребителей. Только читает.
 *
 * @see ./content-snapshot-tree.test.ts
 */
export class ContentSnapshotTree {
  constructor(private readonly snapshot: ContentSnapshot) {}

  /** Шагов в снимке — то, что видит ученик: сумма шагов всех уроков. */
  stepCount(): number {
    return this.snapshot.reduce(
      (sum, project) =>
        sum +
        project.lessons.reduce(
          (inner, lesson) => inner + lesson.stepIds.length,
          0,
        ),
      0,
    );
  }
}
