import { describe, expect, test } from 'bun:test';
import { LevelTitle } from './level-title';

/** Стили двух модулей: префикс уровня и значок статуса — их данные. */
const STYLES = {
  каталог: LevelTitle.of({
    prefix: /^(?:Курс|Этап|Модуль|Проект|Урок|Шаг(?:\s*\d+)?):\s*/iu,
    keepStatusMark: true,
  }),
  программа: LevelTitle.of({
    prefix: /^(?:Проект|Урок|Шаг)(?:\s*\d+)?:\s*/iu,
    keepStatusMark: false,
  }),
};

type StyleName = keyof typeof STYLES;

/** Общие кейсы очистки — по кейсу на стиль: стиль только в имени строки. */
const matrix = (
  cases: readonly (readonly [string, string])[],
): (readonly [StyleName, string, string])[] =>
  (Object.keys(STYLES) as StyleName[]).flatMap((style) =>
    cases.map(([title, expected]) => [style, title, expected] as const),
  );

describe('название уровня — очистка от декора и префикса уровня', () => {
  test.each(
    matrix([
      ['Установка Bun', 'Установка Bun'],
      ['📦 Установка Bun', 'Установка Bun'],
      ['📘 Урок: Первая программа', 'Первая программа'],
      ['Шаг 2: Разбор ошибок', 'Разбор ошибок'],
      ['  Введение в JS  ', 'Введение в JS'],
    ]),
  )('%s очищает «%s» до «%s»', (style, title, expected) => {
    expect(STYLES[style].clean(title)).toBe(expected);
  });
});

// Номер и обрезка от стиля не зависят — их кейсы гоняются один раз: стиль
// проверен выше, на очистке названия.

describe('название уровня — подпись кнопки до 44 знаков', () => {
  const title = STYLES.каталог;

  test('номер с точкой перед названием', () => {
    expect(title.numbered(1, 'Основы')).toBe('1. Основы');
  });

  test('длинное название режется, номер цел', () => {
    expect(
      title.numbered(
        1,
        'Базовые типы и операторы и очень длинное название проекта',
      ),
    ).toBe('1. Базовые типы и операторы и очень...');
  });

  test('подпись не длиннее 44 знаков при двухзначном номере', () => {
    const label = title.numbered(
      12,
      'Очень длинное название проекта с продолжением',
    );

    expect(label.length).toBeLessThanOrEqual(44);
    expect(label.startsWith('12. Очень длинное')).toBe(true);
    expect(label.endsWith('...')).toBe(true);
  });

  test('суффикс прогресса входит в 44 знака, суффикс цел', () => {
    const label = title.numbered(
      2,
      'Очень длинное название проекта с продолжением и ещё словами',
      ' (1/12)',
    );

    expect(label.length).toBeLessThanOrEqual(44);
    expect(label.startsWith('2. Очень длинное')).toBe(true);
    expect(label.endsWith('... (1/12)')).toBe(true);
  });

  test('короткое название с прогрессом не режется', () => {
    expect(title.numbered(3, 'Массивы', ' (0/1)')).toBe('3. Массивы (0/1)');
  });
});

describe('название уровня — обрезка по границе слова', () => {
  const title = STYLES.каталог;

  test('короткое название не режется, ровно по пределу — тоже', () => {
    expect(title.fit('Основы', 44)).toBe('Основы');
    expect(title.fit('Основы', 6)).toBe('Основы');
  });

  test('обрезка не оставляет союз перед многоточием', () => {
    expect(title.fit('Типы данных и операторы', 19)).toBe('Типы данных...');
  });

  test('длинное режется по границе слова: не длиннее предела, с многоточием', () => {
    const fitted = title.fit(
      'Основы архитектуры приложений на платформе с очень длинным названием',
      34,
    );

    expect(fitted.length).toBeLessThanOrEqual(34);
    expect(fitted.endsWith('...')).toBe(true);
    expect(fitted).toBe('Основы архитектуры приложений...');
  });
});
