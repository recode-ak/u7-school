import { describe, expect, test } from 'bun:test';
import { ProgramTitle } from './program-title';

// Стиль программы: префиксы уровня программы (Проект, Урок, Шаг) с номером,
// значки статуса контента (🚧/🗄) не остаются; подпись кнопки — до 44 знаков
// с прогрессом студента, предок в крошках — до 34.

describe('название программы — только её префиксы', () => {
  test.each([
    ['🚀 Проект: Основы JavaScript', 'Основы JavaScript'],
    ['Проект 1: Основы JavaScript', 'Основы JavaScript'],
    ['Урок 3: Циклы', 'Циклы'],
  ])('очищает «%s» до «%s»', (title, expected) => {
    expect(ProgramTitle.clean(title)).toBe(expected);
  });
});

describe('название программы — значок статуса не остаётся', () => {
  test.each([
    ['🚧 Черновик урока', 'Черновик урока'],
    ['🚧 Шаг 2: Черновик урока', 'Черновик урока'],
    ['🗄 Старый проект', 'Старый проект'],
    ['🗄️ Старый проект', 'Старый проект'],
  ])('значок статуса в «%s» не остаётся: «%s»', (title, expected) => {
    expect(ProgramTitle.clean(title)).toBe(expected);
  });
});

describe('название программы — прогресс в подписи кнопки', () => {
  test('прогресс входит в 44 знака, суффикс цел', () => {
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

  test('префикс уровня и статус уходят из подписи', () => {
    expect(ProgramTitle.numbered(4, '📦 Проект: Продвинутый JavaScript')).toBe(
      '4. Продвинутый JavaScript',
    );
    expect(ProgramTitle.numbered(2, '🚧 Задание')).toBe('2. Задание');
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
});
