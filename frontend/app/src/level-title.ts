import type { TitleStyle } from './level-title.types';

/** Значок статуса контента: отметка, а не декор названия. */
const STATUS_MARK = /^(🚧|🗄)️?\s*/u;

/** Ведущий декор: эмодзи, селекторы и пробелы. */
const LEADING_DECOR = /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D|\s)+/u;

/** Союзы и предлоги, которые не оставляем перед многоточием. */
const DANGLING_WORD =
  /\s+(?:и|или|в|во|с|со|к|ко|о|об|на|по|за|из|от|под|над|для|a|an|the|and|or|in|on|at|to|for|of|with)$/iu;

/** Предел подписи inline-кнопки: длиннее Telegram обрезает сам. */
const MAX_LABEL_LENGTH = 44;

/** Многоточие в конце обрезанного названия. */
const ELLIPSIS = '...';

/**
 * Название уровня в тексте и на кнопке: очистка от служебного декора и префикса
 * уровня, номер строки и обрезка по границе слова. Что считается префиксом
 * уровня и остаётся ли значок статуса — данные модуля (`TitleStyle`). Длинное
 * название режется по слову: Telegram обрезает подпись кнопки сам, а крошка без
 * обрезки ломает строку.
 */
export class LevelTitle {
  private constructor(private readonly style: TitleStyle) {}

  /** Название уровня в стиле модуля. */
  static of(style: TitleStyle): LevelTitle {
    return new LevelTitle(style);
  }

  /** Название для строки списка и крошки. */
  clean(title: string): string {
    if (this.style.keepStatusMark) {
      const mark = STATUS_MARK.exec(title);
      if (mark?.[1] !== undefined) {
        return `${mark[1]} ${this.clean(title.slice(mark[0].length))}`;
      }
    }
    return title
      .replace(STATUS_MARK, '')
      .replace(LEADING_DECOR, '')
      .replace(this.style.prefix, '')
      .replace(LEADING_DECOR, '')
      .trim();
  }

  /**
   * Подпись кнопки ребёнка: «{номер}. {название}», номер — как в списке, с 1;
   * `suffix` — прогресс студента «(1/2)» — укладывается в те же 44 знака.
   */
  numbered(number: number, title: string, suffix = ''): string {
    const prefix = `${number}. `;
    const room = MAX_LABEL_LENGTH - prefix.length - suffix.length;
    return `${prefix}${this.fit(this.clean(title), room)}${suffix}`;
  }

  /** Название не длиннее `maxLength`: обрезка по границе слова и многоточие. */
  fit(title: string, maxLength: number): string {
    if (title.length <= maxLength) return title;
    const room = Math.max(5, maxLength - ELLIPSIS.length);
    const sliced = title.slice(0, room);
    const lastSpace = sliced.lastIndexOf(' ');
    const cut = lastSpace > 10 ? sliced.slice(0, lastSpace) : sliced;
    return `${cut.replace(DANGLING_WORD, '').trimEnd()}${ELLIPSIS}`;
  }
}
