import { describe, expect, test } from 'bun:test';
import {
  FINISHED_TREE,
  lessonId,
  PROGRAM_TREE,
  projectId,
  stepId,
  treeAtStep,
} from '../learning-world.test-kit';
import { ProgramTree } from './program-tree';

// Дерево прогресса сопоставляется со снимком по id на всех уровнях:
// не нашёл — пусто, а не ошибка — адрес мог устареть. Текущий шаг — первый со
// статусом `current` в порядке программы; прогресс проекта — сумма счётчиков его
// уроков (статусы и счётчики не пересчитываются, DOM-18).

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

describe('текущий шаг дерева', () => {
  test('шаг со статусом current: проект, урок и шаг — из дерева, а не из снимка', () => {
    expect(tree.current()).toEqual({
      projectId: projectId(1),
      lessonId: lessonId(1),
      stepId: stepId(2),
    });
  });

  test('текущий шаг в другом уроке и проекте — находится по порядку программы', () => {
    expect(ProgramTree.of(treeAtStep(4)).current()).toEqual({
      projectId: projectId(1),
      lessonId: lessonId(2),
      stepId: stepId(4),
    });
    expect(ProgramTree.of(treeAtStep(5)).current()).toEqual({
      projectId: projectId(2),
      lessonId: lessonId(3),
      stepId: stepId(5),
    });
  });

  test('программа пройдена или дерево пусто — текущего шага нет', () => {
    expect(ProgramTree.of(FINISHED_TREE).current()).toBeUndefined();
    expect(ProgramTree.of({ projects: [] }).current()).toBeUndefined();
  });
});

describe('шаги проекта: сумма счётчиков уроков', () => {
  test('проект 1: пройдено и всего шагов по всем урокам', () => {
    expect(tree.projectSteps(projectId(1))).toEqual({ completed: 1, total: 4 });
    expect(tree.projectSteps(projectId(2))).toEqual({ completed: 0, total: 1 });
    expect(ProgramTree.of(treeAtStep(4)).projectSteps(projectId(1))).toEqual({
      completed: 3,
      total: 4,
    });
  });

  test('проекта нет в дереве — пусто', () => {
    expect(tree.projectSteps(projectId(9))).toBeUndefined();
  });
});
