import { LevelTitle } from '@u7-scl/fe-app';

/** Служебный префикс уровня в названии контента программы потока. */
const LEVEL_PREFIX = /^(?:Проект|Урок|Шаг)(?:\s*\d+)?:\s*/iu;

/** Стиль программы: значки статуса контента 🚧 / 🗄 не остаются — на программе их нет. */
const LEVEL_TITLE = LevelTitle.of({
  prefix: LEVEL_PREFIX,
  keepStatusMark: false,
});

/**
 * Название уровня программы: префикс уровня снимается, значок статуса тоже —
 * на программе статуса контента нет. Очистка, номер строки и обрезка (прогресс
 * студента входит в те же 44 знака) — `LevelTitle`.
 */
export class ProgramTitle {
  private constructor() {}

  static clean(title: string): string {
    return LEVEL_TITLE.clean(title);
  }

  static numbered(number: number, title: string, suffix = ''): string {
    return LEVEL_TITLE.numbered(number, title, suffix);
  }

  static fit(title: string, maxLength: number): string {
    return LEVEL_TITLE.fit(title, maxLength);
  }
}
