import { describe, expect, test } from 'bun:test';
import { ROW_LABEL_LIMIT, RowLabel } from './row-label';

// Подпись строки-кнопки беседы: длинное название потока или имя человека
// обрезается до предела кнопки с «…». Ветки обрезки — только здесь: коды
// экранов собирают подпись и проверяют данные (TST-08).

describe('RowLabel — подпись строки', () => {
  test('короче предела — подпись целиком', () => {
    expect(RowLabel.fit('🟡 Осень')).toBe('🟡 Осень');
  });

  test('ровно предел — подпись целиком, без «…»', () => {
    const label = 'я'.repeat(ROW_LABEL_LIMIT);

    const fitted = RowLabel.fit(label);

    expect(fitted).toBe(label);
    expect([...fitted]).toHaveLength(ROW_LABEL_LIMIT);
  });

  test('длиннее предела — обрезана до предела, последний знак «…»', () => {
    const label = 'я'.repeat(ROW_LABEL_LIMIT + 10);

    const fitted = RowLabel.fit(label);

    expect(fitted).toBe(`${'я'.repeat(ROW_LABEL_LIMIT - 1)}…`);
    expect([...fitted]).toHaveLength(ROW_LABEL_LIMIT);
  });

  test('знаки считаются символами: эмодзи в подписи не ломаются', () => {
    const label = '🚪'.repeat(ROW_LABEL_LIMIT + 10);

    expect(RowLabel.fit(label)).toBe(`${'🚪'.repeat(ROW_LABEL_LIMIT - 1)}…`);
  });
});
