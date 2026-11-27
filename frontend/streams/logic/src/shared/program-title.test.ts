import { describe, expect, test } from 'bun:test';
import { ProgramTitle } from './program-title';

// Названия программы: очистка от декора и префиксов уровня по правилам
// каталога курсов, но значки статуса контента (🚧/🗄) не показываются;
// подпись кнопки — до 44 знаков, предок в крошках — до 34 (П-6).

describe('название программы — очистка', () => {
  test.each([
    ['Установка Bun', 'Установка Bun'],
    ['📦 Установка Bun', 'Установка Bun'],
    ['🚀 Проект: Основы JavaScript', 'Основы JavaScript'],
    ['Проект 1: Основы JavaScript', 'Основы JavaScript'],
    ['📘 Урок: Первая программа', 'Первая программа'],
    ['Урок 3: Циклы', 'Циклы'],
    ['Шаг 2: Разбор ошибок', 'Разбор ошибок'],
    ['  Введение в JS  ', 'Введение в JS'],
  ])('очищает «%s» до «%s»', (title, expected) => {
    expect(ProgramTitle.clean(title)).toBe(expected);
  });

  test.each([
    ['🚧 Черновик урока', 'Черновик урока'],
    ['🚧 Шаг 2: Черновик урока', 'Черновик урока'],
    ['🗄 Старый проект', 'Старый проект'],
    ['🗄️ Старый проект', 'Старый проект'],
  ])('значок статуса в «%s» не остаётся: «%s»', (title, expected) => {
    expect(ProgramTitle.clean(title)).toBe(expected);
  });
});

describe('название программы — подпись кнопки до 44 знаков', () => {
  test.each([
    [1, 'Основы', '1. Основы'],
    [4, '📦 Проект: Продвинутый JavaScript', '4. Продвинутый JavaScript'],
    [2, '🚧 Задание', '2. Задание'],
    [
      1,
      'Базовые типы и операторы и очень длинное название проекта',
      '1. Базовые типы и операторы и очень...',
    ],
  ])('подпись %i «%s» — «%s»', (number, title, expected) => {
    expect(ProgramTitle.numbered(number, title)).toBe(expected);
  });

  test('подпись студента: прогресс входит в те же 44 знака, суффикс цел', () => {
    const label = ProgramTitle.numbered(
      2,
      'Очень длинное название проекта с продолжением и ещё словами',
      ' (1/12)',
    );

    expect(label.length).toBeLessThanOrEqual(44);
    expect(label.startsWith('2. Очень длинное')).toBe(true);
    expect(label.endsWith('... (1/12)')).toBe(true);
  });

  test('короткое название с прогрессом не режется', () => {
    expect(ProgramTitle.numbered(3, 'Массивы', ' (0/1)')).toBe(
      '3. Массивы (0/1)',
    );
  });

  test('двузначный номер: подпись не длиннее 44 знаков и с многоточием', () => {
    const label = ProgramTitle.numbered(
      12,
      'Проект: Очень длинное название проекта с продолжением',
    );

    expect(label.length).toBeLessThanOrEqual(44);
    expect(label.startsWith('12. Очень длинное')).toBe(true);
    expect(label.endsWith('...')).toBe(true);
  });
});

describe('название программы — предок в крошках до 34 знаков', () => {
  test('короткое название не режется, ровно по пределу — тоже', () => {
    const exact = 'а'.repeat(34);

    expect(ProgramTitle.fit('Основы', 34)).toBe('Основы');
    expect(ProgramTitle.fit(exact, 34)).toBe(exact);
  });

  test('длинное режется по границе слова: не длиннее 34, с многоточием', () => {
    const fitted = ProgramTitle.fit(
      'Основы архитектуры приложений на платформе с очень длинным названием',
      34,
    );

    expect(fitted.length).toBeLessThanOrEqual(34);
    expect(fitted.endsWith('...')).toBe(true);
    expect(fitted).toBe('Основы архитектуры приложений...');
  });

  test('обрезка не оставляет союз или предлог перед многоточием', () => {
    expect(ProgramTitle.fit('Типы данных и операторы', 19)).toBe(
      'Типы данных...',
    );
  });
});
