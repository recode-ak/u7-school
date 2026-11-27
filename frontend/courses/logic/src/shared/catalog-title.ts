/** Значок статуса контента: отметка, а не декор названия. */
const STATUS_MARK = /^(🚧|🗄)️?\s*/u;

/** Ведущий декор: эмодзи, селекторы и пробелы. */
const LEADING_DECOR = /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+/u;

/** Служебный префикс уровня в названии контента. */
const LEVEL_PREFIX = /^(?:Курс|Этап|Модуль|Проект|Урок|Шаг(?:\s*\d+)?):\s*/iu;

/** Союзы и предлоги, которые не оставляем перед многоточием. */
const DANGLING_WORD =
  /\s+(?:и|или|в|во|с|со|к|ко|о|об|на|по|за|из|от|под|над|для|a|an|the|and|or|in|on|at|to|for|of|with)$/iu;

/** Предел подписи inline-кнопки: длиннее Telegram обрезает сам. */
const MAX_LABEL_LENGTH = 44;

/** Многоточие в конце обрезанного названия. */
const ELLIPSIS = '...';

/**
 * Название уровня каталога в тексте и на кнопке: очистка от служебного
 * декора, номер строки и обрезка по границе слова. Ведущие эмодзи и префикс
 * уровня убираются, значок 🚧 / 🗄 остаётся — он говорит о статусе. Длинное
 * название режется по слову: Telegram обрезает подпись кнопки сам, а крошка
 * без обрезки ломает строку.
 */
export class CatalogTitle {
  private constructor() {}

  /** Название для строки списка. */
  static clean(title: string): string {
    const mark = STATUS_MARK.exec(title);
    if (mark?.[1] !== undefined) {
      return `${mark[1]} ${CatalogTitle.clean(title.slice(mark[0].length))}`;
    }
    return title
      .replace(LEADING_DECOR, '')
      .replace(LEVEL_PREFIX, '')
      .replace(LEADING_DECOR, '')
      .trim();
  }

  /** Подпись кнопки ребёнка: «{номер}. {название}», номер — как в списке, с 1. */
  static numbered(number: number, title: string): string {
    const prefix = `${number}. `;
    const room = MAX_LABEL_LENGTH - prefix.length;
    return `${prefix}${CatalogTitle.fit(CatalogTitle.clean(title), room)}`;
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
