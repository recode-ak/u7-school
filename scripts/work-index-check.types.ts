/** Вход `WorkIndexCheck`: имена записей `work/` и `work/maps/`, текст `work/index.md`. */
export interface WorkIndexInput {
  /** Записи верхнего уровня `work/` — файлы и каталоги, без пути. */
  readonly entries: readonly string[];
  /** Файлы `work/maps/`, без пути. */
  readonly maps: readonly string[];
  /** Текст `work/index.md`. */
  readonly index: string;
}
