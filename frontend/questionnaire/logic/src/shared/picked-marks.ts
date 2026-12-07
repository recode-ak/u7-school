import type { MarkOption } from './picked-marks.types';

/** Метка отмеченного варианта: канал показывает её в подписи строки. */
const MARK = '✅ ';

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

  /** Строки отметок в порядке вариантов: у отмеченных метка «✅ » перед подписью. */
  static rows(
    options: readonly MarkOption[],
    picked: readonly string[],
  ): MarkOption[] {
    return options.map((option) => ({
      code: option.code,
      label: picked.includes(option.code)
        ? `${MARK}${option.label}`
        : option.label,
    }));
  }
}
