import { describe, expect, test } from 'bun:test';
import { CatalogTitle } from './catalog-title';

describe('название уровня каталога', () => {
  test.each([
    ['Установка Bun', 'Установка Bun'],
    ['📦 Установка Bun', 'Установка Bun'],
    ['Модуль: JavaScript Основы', 'JavaScript Основы'],
    ['🚀 Этап: Синтаксис', 'Синтаксис'],
    ['Шаг 2: Разбор ошибок', 'Разбор ошибок'],
    ['📘 Урок: Первая программа', 'Первая программа'],
    ['🚧 Шаг 2: Черновик урока', '🚧 Черновик урока'],
    ['🗄️ Старый проект', '🗄 Старый проект'],
    ['  Введение в JS  ', 'Введение в JS'],
  ])('очищает «%s» до «%s»', (title, expected) => {
    expect(CatalogTitle.clean(title)).toBe(expected);
  });

  test.each([
    [1, 'Основы', '1. Основы'],
    [4, '📦 Модуль: Продвинутый JavaScript', '4. Продвинутый JavaScript'],
    [
      1,
      'Базовые типы и операторы и очень длинное название проекта',
      '1. Базовые типы и операторы и очень...',
    ],
  ])('подпись кнопки %i «%s» — «%s»', (number, title, expected) => {
    expect(CatalogTitle.numbered(number, title)).toBe(expected);
  });

  test('подпись кнопки не длиннее 44 знаков при двухзначном номере', () => {
    const label = CatalogTitle.numbered(
      12,
      'Проект: Очень длинное название проекта с продолжением',
    );

    expect(label.length).toBeLessThanOrEqual(44);
    expect(label.startsWith('12. Очень длинное')).toBe(true);
    expect(label.endsWith('...')).toBe(true);
  });

  test('короткое название не режется', () => {
    expect(CatalogTitle.fit('Основы', 44)).toBe('Основы');
    expect(CatalogTitle.fit('Основы', 6)).toBe('Основы');
  });

  test('обрезка по словам не оставляет союз перед многоточием', () => {
    expect(CatalogTitle.fit('Типы данных и операторы', 19)).toBe(
      'Типы данных...',
    );
  });
});
