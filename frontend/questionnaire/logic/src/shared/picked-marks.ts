import type { MarkOption } from './picked-marks.types';

/**
 * Отметки вариантов множественного вопроса. Ответ копится в адресе экрана
 * кодами, а не нажатиями, поэтому порядок отметок — порядок вариантов:
 * в `answer` уходит стабильный массив. Коды вне вариантов в результат не
 * попадают.
 */
export class PickedMarks {
  private constructor() {}

  /** Отметки после нажатия на `code`: есть — снимает, нет — добавляет; неизвестный код игнорируется. */
  static toggle(
    options: readonly MarkOption[],
    picked: readonly string[],
    code: string,
  ): string[] {
    const marked = new Set(picked);
    if (options.some((option) => option.code === code)) {
      if (marked.has(code)) marked.delete(code);
      else marked.add(code);
    }
    return options
      .map((option) => option.code)
      .filter((optionCode) => marked.has(optionCode));
  }

  /** Наборы кодов равны, порядок не важен. */
  static same(left: readonly string[], right: readonly string[]): boolean {
    const set = new Set(left);
    return set.size === new Set(right).size && right.every((c) => set.has(c));
  }
}
