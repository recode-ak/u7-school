import { describe, expect, test } from 'bun:test';
import type { ContentSnapshot } from './content-snapshot';
import { ContentSnapshotTree } from './content-snapshot-tree';

// Снимок контента модуля как дерево проектов, уроков и шагов. Шагов в снимке —
// то, что видит ученик: сумма `stepIds` всех уроков всех проектов.

const P1 = 'a0000000-0000-4000-8000-000000000001';
const P2 = 'a0000000-0000-4000-8000-000000000002';

const lesson = (n: number) => ({
  lessonId: `b0000000-0000-4000-8000-00000000000${n}`,
  lessonTitle: `Урок ${n}`,
  stepIds: Array.from(
    { length: n },
    (_, i) => `c0000000-0000-4000-8000-0000000000${n}${i}`,
  ),
});

describe('ContentSnapshotTree — шаги', () => {
  test('сумма шагов всех уроков всех проектов', () => {
    const snapshot: ContentSnapshot = [
      {
        projectId: P1,
        projectTitle: 'Проект 1',
        lessons: [lesson(1), lesson(2)],
      },
      { projectId: P2, projectTitle: 'Проект 2', lessons: [lesson(3)] },
    ];

    expect(new ContentSnapshotTree(snapshot).stepCount()).toBe(6);
  });

  test('пустой снимок и проект без уроков — 0 шагов', () => {
    expect(new ContentSnapshotTree([]).stepCount()).toBe(0);
    expect(
      new ContentSnapshotTree([
        { projectId: P1, projectTitle: 'Проект 1', lessons: [] },
      ]).stepCount(),
    ).toBe(0);
  });
});
