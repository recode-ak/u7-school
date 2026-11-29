import { describe, expect, test } from 'bun:test';
import { ListPlace } from './list-place';

describe('место уровня в списке родителя', () => {
  const ids = ['a', 'b', 'c'];

  test('середина списка: позиция и оба соседа', () => {
    expect(ListPlace.of(ids, 1)).toEqual({
      position: { index: 1, total: 3 },
      prevId: 'a',
      nextId: 'c',
    });
  });

  test('первый элемент: соседа спереди нет', () => {
    expect(ListPlace.of(ids, 0)).toEqual({
      position: { index: 0, total: 3 },
      nextId: 'b',
    });
  });

  test('последний элемент: соседа сзади нет', () => {
    expect(ListPlace.of(ids, 2)).toEqual({
      position: { index: 2, total: 3 },
      prevId: 'b',
    });
  });

  test('позиция без соседей: листания нет', () => {
    expect(ListPlace.position(0, 4)).toEqual({ index: 0, total: 4 });
  });
});
