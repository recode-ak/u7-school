/** Значок статуса контента: отметка, а не декор названия. */
const STATUS_MARK = /^(🚧|🗄)️?\s*/u;

/** Ведущий декор: эмодзи, селекторы и пробелы. */
const LEADING_DECOR = /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+/u;

/** Служебный префикс уровня в названии контента. */
const LEVEL_PREFIX = /^(?:Курс|Этап|Модуль|Проект|Урок|Шаг(?:\s*\d+)?):\s*/iu;

/**
 * Название ребёнка каталога без служебного декора: ведущие эмодзи и префикс
 * уровня убраны, значок 🚧 / 🗄 остаётся перед названием — он говорит о
 * статусе, а не украшает.
 */
export class ChildButtonTitle {
  private constructor() {}

  /** Название для кнопки и строки списка. */
  static clean(title: string): string {
    const mark = STATUS_MARK.exec(title);
    if (mark?.[1] !== undefined) {
      return `${mark[1]} ${ChildButtonTitle.clean(title.slice(mark[0].length))}`;
    }
    return title
      .replace(LEADING_DECOR, '')
      .replace(LEVEL_PREFIX, '')
      .replace(LEADING_DECOR, '')
      .trim();
  }

  /** Подпись кнопки ребёнка: «{n}. {название}», `index` — с нуля. */
  static numbered(index: number, title: string): string {
    return `${index + 1}. ${ChildButtonTitle.clean(title)}`;
  }
}
