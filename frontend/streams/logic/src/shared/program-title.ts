import { LevelTitle } from '@u7-scl/fe-app';

/** Служебный префикс уровня в названии контента программы потока. */
const LEVEL_PREFIX = /^(?:Проект|Урок|Шаг)(?:\s*\d+)?:\s*/iu;

/** Стиль программы: значки статуса контента 🚧 / 🗄 не остаются — на программе их нет. */
const LEVEL_TITLE = LevelTitle.of({
  prefix: LEVEL_PREFIX,
  keepStatusMark: false,
});

/**
 * Название уровня программы в тексте и на кнопке: очистка от служебного
 * декора и префикса уровня, номер строки и обрезка по границе слова. Прогресс
 * студента «(1/2)» входит в те же 44 знака.
 */
export class ProgramTitle {
  private constructor() {}

  /** Название для строки списка и крошки. */
  static clean(title: string): string {
    return LEVEL_TITLE.clean(title);
  }

  /**
   * Подпись кнопки ребёнка: «{номер}. {название}», номер — как в списке, с 1;
   * `suffix` — прогресс студента «(1/2)» — укладывается в те же 44 знака.
   */
  static numbered(number: number, title: string, suffix = ''): string {
    return LEVEL_TITLE.numbered(number, title, suffix);
  }

  /** Название не длиннее `maxLength`: обрезка по границе слова и многоточие. */
  static fit(title: string, maxLength: number): string {
    return LEVEL_TITLE.fit(title, maxLength);
  }
}
