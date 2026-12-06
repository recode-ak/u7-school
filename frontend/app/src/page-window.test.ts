import { describe, expect, test } from 'bun:test';
import { PageWindow } from './page-window';

describe('окно страницы', () => {
  const items = ['a', 'b', 'c', 'd', 'e'];

  test('первая страница — первые строки и страниц три', () => {
    expect(PageWindow.of(items, undefined, 2)).toEqual({
      rows: ['a', 'b'],
      page: 0,
      pages: 3,
      offset: 0,
    });
  });

  test('средняя страница — своё окно и смещение', () => {
    expect(PageWindow.of(items, 1, 2)).toEqual({
      rows: ['c', 'd'],
      page: 1,
      pages: 3,
      offset: 2,
    });
  });

  test('последняя страница — остаток списка', () => {
    expect(PageWindow.of(items, 2, 2)).toEqual({
      rows: ['e'],
      page: 2,
      pages: 3,
      offset: 4,
    });
  });

  test('номер за концом — последняя страница и её окно', () => {
    expect(PageWindow.of(items, 9, 2)).toEqual({
      rows: ['e'],
      page: 2,
      pages: 3,
      offset: 4,
    });
  });

  test('пустой список — страница 0 из 1 без строк', () => {
    expect(PageWindow.of([], undefined, 3)).toEqual({
      rows: [],
      page: 0,
      pages: 1,
      offset: 0,
    });
  });

  test('строк ровно на страницу — страница одна', () => {
    expect(PageWindow.of(['a', 'b'], 0, 2)).toEqual({
      rows: ['a', 'b'],
      page: 0,
      pages: 1,
      offset: 0,
    });
  });
});

describe('края листания', () => {
  test('предыдущая есть у всех, кроме первой страницы', () => {
    expect(PageWindow.hasPrev(0)).toBe(false);
    expect(PageWindow.hasPrev(1)).toBe(true);
  });

  test('следующая есть у всех, кроме последней; одна страница — краёв два', () => {
    expect(PageWindow.hasNext(0, 3)).toBe(true);
    expect(PageWindow.hasNext(2, 3)).toBe(false);
    expect(PageWindow.hasNext(0, 1)).toBe(false);
  });
});
