import { LevelTitle } from '@u7-scl/fe-app';

/** Служебный префикс уровня в названии контента курсов. */
const LEVEL_PREFIX = /^(?:Курс|Этап|Модуль|Проект|Урок|Шаг(?:\s*\d+)?):\s*/iu;

/** Стиль каталога: значок 🚧 / 🗄 остаётся — он говорит о статусе контента. */
const LEVEL_TITLE = LevelTitle.of({
  prefix: LEVEL_PREFIX,
  keepStatusMark: true,
});

/**
 * Название уровня каталога в тексте и на кнопке: очистка от служебного
 * декора, номер строки и обрезка по границе слова. Ведущие эмодзи и префикс
 * уровня убираются, значок статуса остаётся. Длинное название режется по
 * слову: Telegram обрезает подпись кнопки сам, а крошка без обрезки ломает
 * строку.
 */
export class CatalogTitle {
  private constructor() {}

  /** Название для строки списка. */
  static clean(title: string): string {
    return LEVEL_TITLE.clean(title);
  }

  /** Подпись кнопки ребёнка: «{номер}. {название}», номер — как в списке, с 1. */
  static numbered(number: number, title: string): string {
    return LEVEL_TITLE.numbered(number, title);
  }

  /** Название не длиннее `maxLength`: обрезка по границе слова и многоточие. */
  static fit(title: string, maxLength: number): string {
    return LEVEL_TITLE.fit(title, maxLength);
  }
}
