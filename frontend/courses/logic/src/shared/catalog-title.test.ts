import { describe, expect, test } from 'bun:test';
import { CatalogTitle } from './catalog-title';

// Стиль каталога: префиксы уровня курсов (Курс, Этап, Модуль, Проект, Урок,
// Шаг) и значок статуса контента, который остаётся в названии.

describe('название уровня каталога — только его префиксы', () => {
  test.each([
    ['Модуль: JavaScript Основы', 'JavaScript Основы'],
    ['🚀 Этап: Синтаксис', 'Синтаксис'],
  ])('очищает «%s» до «%s»', (title, expected) => {
    expect(CatalogTitle.clean(title)).toBe(expected);
  });
});

describe('название уровня каталога — значок статуса остаётся', () => {
  test.each([
    ['🚧 Шаг 2: Черновик урока', '🚧 Черновик урока'],
    ['🗄️ Старый проект', '🗄 Старый проект'],
  ])('значок статуса в «%s» остаётся: «%s»', (title, expected) => {
    expect(CatalogTitle.clean(title)).toBe(expected);
  });
});

describe('название уровня каталога — подпись кнопки', () => {
  test('префикс уровня уходит из подписи', () => {
    expect(CatalogTitle.numbered(4, '📦 Модуль: Продвинутый JavaScript')).toBe(
      '4. Продвинутый JavaScript',
    );
  });
});
