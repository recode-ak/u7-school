import { describe, expect, test } from 'bun:test';
import {
  lessonId,
  PROGRAM_TREE,
  projectId,
  stepId,
} from '../streams-world.test-kit';
import { ProgramTree } from './program-tree';

// Дерево прогресса сопоставляется со снимком по id на всех уровнях (приёмка
// П-4): не нашёл — пусто, а не ошибка — адрес мог устареть.

const tree = ProgramTree.of(PROGRAM_TREE);

describe('сопоставление дерева прогресса по id', () => {
  test('проект находится по id, а не по месту в списке', () => {
    expect(tree.project(projectId(2))).toMatchObject({
      projectId: projectId(2),
      status: 'locked',
      completedLessons: 0,
      totalLessons: 1,
    });
  });

  test('урок находится по id внутри своего проекта', () => {
    expect(tree.lesson(projectId(1), lessonId(1))).toMatchObject({
      lessonId: lessonId(1),
      status: 'current',
      completedSteps: 1,
      totalSteps: 3,
    });
  });

  test('шаг находится по id внутри своего урока', () => {
    expect(tree.step(projectId(1), lessonId(1), stepId(3))).toEqual({
      stepId: stepId(3),
      status: 'locked',
      index: 3,
    });
  });

  test('проекта нет в дереве — пусто', () => {
    expect(tree.project(projectId(9))).toBeUndefined();
  });

  test('урок из другого проекта — пусто, даже если id есть в дереве', () => {
    expect(tree.lesson(projectId(2), lessonId(1))).toBeUndefined();
    expect(tree.lesson(projectId(9), lessonId(1))).toBeUndefined();
  });

  test('шаг из другого урока — пусто, даже если id есть в дереве', () => {
    expect(tree.step(projectId(1), lessonId(2), stepId(1))).toBeUndefined();
    expect(tree.step(projectId(1), lessonId(9), stepId(1))).toBeUndefined();
  });

  test('пустое дерево — пусто на всех уровнях', () => {
    const empty = ProgramTree.of({ projects: [] });

    expect(empty.project(projectId(1))).toBeUndefined();
    expect(empty.lesson(projectId(1), lessonId(1))).toBeUndefined();
    expect(empty.step(projectId(1), lessonId(1), stepId(1))).toBeUndefined();
  });
});
