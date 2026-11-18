/**
 * Сведения о школе, нужные экранам школы: данные при сборке кода
 * экранов, а не чтение UC. Узкий тип, структурно совместимый со школой
 * приложения: корень сборки передаёт её как есть.
 */
export type SchoolFacts = {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly address: string;
  readonly contacts: { readonly phone: string; readonly site?: string };
  /** Менторы школы — `uuid` людей. */
  readonly mentors: readonly string[];
  /** Сообщество школы — ссылка на группу. */
  readonly communityGroup: { readonly url: string };
};
