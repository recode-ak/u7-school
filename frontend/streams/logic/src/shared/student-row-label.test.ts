import { describe, expect, test } from 'bun:test';
import { ROW_LABEL_LIMIT } from '@u7-scl/fe-app';
import { StudentRowLabel } from './student-row-label';

// Подпись строки списка студентов: «{значок} {имя} — N%». Длинное имя
// усекается так, чтобы вся подпись уложилась в предел кнопки беседы, а
// процент не потерялся; имени нет — «Студент». Знаки считаются символами, а не
// байтами, как у `RowLabel`.

describe('StudentRowLabel — подпись строки', () => {
  test('короткое имя — «значок имя — N%» целиком', () => {
    expect(StudentRowLabel.of('🏃', 'Алия Ментор', 45)).toBe(
      '🏃 Алия Ментор — 45%',
    );
  });

  test('имени нет — «Студент»', () => {
    expect(StudentRowLabel.of('🚫', undefined, 0)).toBe('🚫 Студент — 0%');
  });

  test('подпись ровно в предел — имя целиком, без «…»', () => {
    const name = 'я'.repeat(35);

    const label = StudentRowLabel.of('🏃', name, 100);

    expect(label).toBe(`🏃 ${name} — 100%`);
    expect([...label]).toHaveLength(ROW_LABEL_LIMIT);
  });

  test('40-значное имя — усечено «…» внутри имени, подпись в предел, процент на месте', () => {
    const label = StudentRowLabel.of('🏃', 'я'.repeat(40), 100);

    expect(label).toBe(`🏃 ${'я'.repeat(34)}… — 100%`);
    expect([...label]).toHaveLength(ROW_LABEL_LIMIT);
  });

  test('значок из двух знаков («⚠️») и однозначный процент — предел соблюдён, процент цел', () => {
    const label = StudentRowLabel.of('⚠️', 'Ы'.repeat(60), 7);

    expect([...label].length).toBeLessThanOrEqual(ROW_LABEL_LIMIT);
    expect(label.startsWith('⚠️ Ы')).toBe(true);
    expect(label.endsWith('… — 7%')).toBe(true);
  });
});
