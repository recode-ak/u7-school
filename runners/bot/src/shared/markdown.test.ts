import { describe, expect, test } from 'bun:test';
import { validateMarkdownV2 } from '../../tests/helpers/markdown-validator';
import { safeConvert } from './markdown';

describe('safeConvert', () => {
  // ── Таблицы ──

  test('таблица преобразуется в список с | разделителем', () => {
    const input = ['| A | B |', '|---|---|', '| 1 | 2 |', '| 3 | 4 |'].join(
      '\n',
    );

    const result = safeConvert(input);
    // convert() экранирует | через escapeSymbols → \|
    expect(result).toContain('• A \\| B');
    expect(result).toContain('• 1 \\| 2');
    expect(result).toContain('• 3 \\| 4');
  });

  test('таблица с форматированием в ячейках', () => {
    const input = [
      '| **Жирный** | `code` |',
      '|----|----|',
      '| текст | `import { x }` |',
    ].join('\n');

    const result = safeConvert(input);
    // convert() обрабатывает **bold** → *bold* и `code` → `code`
    expect(result).toContain('*Жирный*');
    expect(result).toContain('`code`');
    expect(result).toContain('`import { x }`');
  });

  test('таблица внутри кодового блока не преобразуется', () => {
    const input = ['```', '| A | B |', '|---|---|', '| 1 | 2 |', '```'].join(
      '\n',
    );

    const result = safeConvert(input);
    // Внутри ``` таблица остаётся нетронутой
    expect(result).toContain('| A | B |');
    expect(result).toContain('|---|---|');
    expect(result).toContain('| 1 | 2 |');
  });

  // ── Blockquote + ссылка (баг из p4-l4) ──

  test('blockquote со ссылкой — сохраняет > и ссылку', () => {
    const input =
      '> Текст со ссылкой: [MDN: Array](https://example.com/Global_Objects/Array).';

    const result = safeConvert(input);
    // > сохранён (convert выводит как есть, Telegram это принимает)
    expect(result).toContain('>');
    // Ссылка сохранена
    expect(result).toContain('[MDN: Array]');
    // Выход валиден с точки зрения MarkdownV2
    const v = validateMarkdownV2(result);
    expect(v.valid).toBe(true);
  });

  // ── Hard break: `\` перед переносом (баг «Проверь имя основной ветки») ──

  test('hard break (два пробела в конце строки) → валидный перенос без \\', () => {
    const result = safeConvert('Строка один  \nСтрока два\n');

    // Голый слеш перед переносом снят
    expect(result).not.toContain('\\\n');
    // Перенос строки сохранён
    expect(result.split('\n')[0]).toContain('Строка один');
    expect(validateMarkdownV2(result).valid).toBe(true);
  });

  test('hard break через обратный слеш в исходнике → тот же результат', () => {
    const result = safeConvert('Строка один\\\nСтрока два\n');

    expect(result).not.toContain('\\\n');
    expect(validateMarkdownV2(result).valid).toBe(true);
  });

  test('перенос внутри кодового блока с \\ не искажается (bash-континуация)', () => {
    const input = ['```bash', 'docker run \\', '  --rm alpine', '```'].join(
      '\n',
    );

    const result = safeConvert(input);
    // Внутри pre `\\` — легитимно экранированный слеш, не трогаем
    expect(result).toContain('docker run \\\\\n');
    expect(validateMarkdownV2(result).valid).toBe(true);
  });

  test('контент с hard break внутри списка + код-блоками — валиден (шаг p1-l2)', () => {
    // Из шага «Проверь имя основной ветки» — из-за него застревал студент
    const input = [
      '- Если увидел `main` — всё в порядке, иди дальше',
      '- Если увидел что-то другое, то выдай ИИ ассистенту промпт: "Как переименовать ветку в main?".  ',
      'Возможно нужно указать свою операционную систему.',
      '',
      '```',
      'git branch --show-current',
      '```',
    ].join('\n');

    const result = safeConvert(input);
    expect(validateMarkdownV2(result).valid).toBe(true);
  });
});
