/** Значок статуса контента: отметка, а не часть названия. */
const STATUS_MARK = /^(🚧|🗄)️?\s*/u;

/** Ведущий декор: эмодзи, селекторы и пробелы. */
const LEADING_DECOR = /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+/u;

/** Служебный префикс уровня в названии контента. */
const LEVEL_PREFIX = /^(?:Проект|Урок|Шаг)(?:\s*\d+)?:\s*/iu;

/** Союзы и предлоги, которые не оставляем перед многоточием. */
const DANGLING_WORD =
  /\s+(?:и|или|в|во|с|со|к|ко|о|об|на|по|за|из|от|под|над|для|a|an|the|and|or|in|on|at|to|for|of|with)$/iu;

/** Предел подписи inline-кнопки: длиннее Telegram обрезает сам. */
const MAX_LABEL_LENGTH = 44;

/** Многоточие в конце обрезанного названия. */
const ELLIPSIS = '...';

/**
 * Название уровня программы в тексте и на кнопке: очистка от служебного
 * декора и префикса уровня, номер строки и обрезка по границе слова. Значки
 * статуса контента (🚧 / 🗄) не остаются: на программе их нет.
 */
export class ProgramTitle {
  private constructor() {}

  /** Название для строки списка и крошки. */
  static clean(title: string): string {
    return title
      .replace(STATUS_MARK, '')
      .replace(LEADING_DECOR, '')
      .replace(LEVEL_PREFIX, '')
      .replace(LEADING_DECOR, '')
      .trim();
  }

  /**
   * Подпись кнопки ребёнка: «{номер}. {название}», номер — как в списке, с 1;
   * `suffix` — прогресс студента «(1/2)» — укладывается в те же 44 знака.
   */
  static numbered(number: number, title: string, suffix = ''): string {
    const prefix = `${number}. `;
    return `${prefix}${ProgramTitle.fit(
      ProgramTitle.clean(title),
      MAX_LABEL_LENGTH - prefix.length - suffix.length,
    )}${suffix}`;
  }

  /** Название не длиннее `maxLength`: обрезка по границе слова и многоточие. */
  static fit(title: string, maxLength: number): string {
    if (title.length <= maxLength) return title;
    const room = Math.max(5, maxLength - ELLIPSIS.length);
    const sliced = title.slice(0, room);
    const lastSpace = sliced.lastIndexOf(' ');
    const cut = lastSpace > 10 ? sliced.slice(0, lastSpace) : sliced;
    return `${cut.replace(DANGLING_WORD, '').trimEnd()}${ELLIPSIS}`;
  }
}
