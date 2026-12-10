import { describe, expect, test } from 'bun:test';
import { OptionLine } from './option-line';

// Строка варианта анкеты в списке выбора: подпись и уточнение «Другое»,
// длинное уточнение режется целыми графемами с «…».

describe('OptionLine', () => {
  test('без уточнения — подпись как есть', () => {
    expect(OptionLine.of('Другое')).toBe('Другое');
  });

  test('короткое уточнение — целиком в кавычках', () => {
    expect(OptionLine.of('Другое', 'Rust')).toBe('Другое: «Rust»');
  });

  test('длинное — до предела графем и «…»; эмодзи не рвётся', () => {
    const line = OptionLine.of('Другое', '👍🏽'.repeat(200));

    expect(line.startsWith('Другое: «')).toBe(true);
    expect(line.endsWith('…»')).toBe(true);
    expect([...new Intl.Segmenter().segment(line)].length).toBeLessThan(
      OptionLine.LIMIT + 15,
    );
    expect(line).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });
});
