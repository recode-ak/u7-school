/** Три формы счётного существительного: «один», «два» и множества. */
type CountedForms = readonly [one: string, few: string, many: string];

const LESSONS: CountedForms = ['урок', 'урока', 'уроков'];
const STEPS: CountedForms = ['шаг', 'шага', 'шагов'];

/**
 * Склонение счётного существительного программы по числу: форму решают две
 * последние цифры — 11–14 множества, иначе 1 — «один», 2–4 — «два», 0 и 5–9 —
 * множества.
 */
export class CountedNoun {
  private constructor() {}

  /** «2 урока» — число и форма для уроков проекта. */
  static lessons(count: number): string {
    return CountedNoun.text(count, LESSONS);
  }

  /** «5 шагов» — число и форма для шагов урока. */
  static steps(count: number): string {
    return CountedNoun.text(count, STEPS);
  }

  private static text(count: number, forms: CountedForms): string {
    const lastTwo = count % 100;
    const last = count % 10;
    const form =
      lastTwo >= 11 && lastTwo <= 14
        ? forms[2]
        : last === 1
          ? forms[0]
          : last >= 2 && last <= 4
            ? forms[1]
            : forms[2];
    return `${count} ${form}`;
  }
}
