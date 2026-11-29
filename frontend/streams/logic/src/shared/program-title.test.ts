import { describe, expect, test } from 'bun:test';
import { ProgramTitle } from './program-title';

// Стиль программы: префиксы уровня программы (Проект, Урок, Шаг) с номером,
// значки статуса контента (🚧/🗄) не остаются. Номер, суффикс прогресса и
// обрезка по границе слова общие для стилей — их проверяет
// `fe-app/src/level-title.test.ts`.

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

describe('название программы — стиль в подписи кнопки', () => {
  test('префикс уровня и статус уходят из подписи', () => {
    expect(ProgramTitle.numbered(4, '📦 Проект: Продвинутый JavaScript')).toBe(
      '4. Продвинутый JavaScript',
    );
    expect(ProgramTitle.numbered(2, '🚧 Задание')).toBe('2. Задание');
  });
});
