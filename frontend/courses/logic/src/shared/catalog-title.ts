import { LevelTitle } from '@u7-scl/fe-app';

/** Служебный префикс уровня в названии контента курсов. */
const LEVEL_PREFIX = /^(?:Курс|Этап|Модуль|Проект|Урок|Шаг(?:\s*\d+)?):\s*/iu;

/** Стиль каталога: значок 🚧 / 🗄 остаётся — он говорит о статусе контента. */
const LEVEL_TITLE = LevelTitle.of({
  prefix: LEVEL_PREFIX,
  keepStatusMark: true,
});

/**
 * Название уровня каталога: префикс уровня снимается, значок статуса остаётся.
 * Очистка, номер строки и обрезка — `LevelTitle`.
 */
export class CatalogTitle {
  private constructor() {}

  static clean(title: string): string {
    return LEVEL_TITLE.clean(title);
  }

  static numbered(number: number, title: string): string {
    return LEVEL_TITLE.numbered(number, title);
  }

  static fit(title: string, maxLength: number): string {
    return LEVEL_TITLE.fit(title, maxLength);
  }
}
