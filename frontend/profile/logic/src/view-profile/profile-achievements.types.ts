/** Источники достижений карточки: нашлось ли у человека то, что их даёт. */
export type AchievementSources = {
  /** Участвовал хотя бы в одном потоке. */
  readonly student: boolean;
  /** Ведёт или вёл хотя бы один поток. */
  readonly mentor: boolean;
  /** Автор хотя бы одного курса. */
  readonly courses: boolean;
  /** Автор хотя бы одного опубликованного модуля. */
  readonly modules: boolean;
};
