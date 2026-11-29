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

/** Общие кейсы — по кейсу на стиль: стиль только в имени строки. */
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

describe('название уровня — подпись кнопки до 44 знаков', () => {
  test.each(
    matrix([
      ['Основы', '1. Основы'],
      [
        'Базовые типы и операторы и очень длинное название проекта',
        '1. Базовые типы и операторы и очень...',
      ],
    ]),
  )('%s: подпись 1 «%s» — «%s»', (style, title, expected) => {
    expect(STYLES[style].numbered(1, title)).toBe(expected);
  });

  test.each(Object.keys(STYLES) as StyleName[])(
    '%s: подпись не длиннее 44 знаков при двухзначном номере',
    (style) => {
      const label = STYLES[style].numbered(
        12,
        'Очень длинное название проекта с продолжением',
      );

      expect(label.length).toBeLessThanOrEqual(44);
      expect(label.startsWith('12. Очень длинное')).toBe(true);
      expect(label.endsWith('...')).toBe(true);
    },
  );
});

describe('название уровня — обрезка по границе слова', () => {
  test.each(Object.keys(STYLES) as StyleName[])(
    '%s: короткое название не режется',
    (style) => {
      expect(STYLES[style].fit('Основы', 44)).toBe('Основы');
      expect(STYLES[style].fit('Основы', 6)).toBe('Основы');
    },
  );

  test.each(Object.keys(STYLES) as StyleName[])(
    '%s: обрезка не оставляет союз перед многоточием',
    (style) => {
      expect(STYLES[style].fit('Типы данных и операторы', 19)).toBe(
        'Типы данных...',
      );
    },
  );
});
