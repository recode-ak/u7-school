/** Три формы счётного существительного: «один», «два» и множества. */
export type CountedNounForms = readonly [
  one: string,
  few: string,
  many: string,
];

const MODULES: CountedNounForms = ['модуль', 'модуля', 'модулей'];
const PROJECTS: CountedNounForms = ['проект', 'проекта', 'проектов'];
const LESSONS: CountedNounForms = ['урок', 'урока', 'уроков'];
const STEPS: CountedNounForms = ['шаг', 'шага', 'шагов'];

/**
 * Склонение счётного существительного по числу. Форму решают две последние
 * цифры: 11–14 — форма множества; иначе последняя цифра 1 — форма «один»
 * (21 модуль), 2–4 — форма «два» (22 модуля), 0 и 5–9 — множества.
 */
export class CountedNoun {
  private constructor(private readonly forms: CountedNounForms) {}

  static of(forms: CountedNounForms): CountedNoun {
    return new CountedNoun(forms);
  }

  /** Модули, проекты, уроки и шаги каталога — формы для счёта детей. */
  static readonly MODULES = CountedNoun.of(MODULES);
  static readonly PROJECTS = CountedNoun.of(PROJECTS);
  static readonly LESSONS = CountedNoun.of(LESSONS);
  static readonly STEPS = CountedNoun.of(STEPS);

  /** Число вместе с формой: «2 модуля». */
  text(count: number): string {
    return `${count} ${this.form(count)}`;
  }

  private form(count: number): string {
    const [one, few, many] = this.forms;
    const tail = Math.abs(count) % 100;
    const last = tail % 10;
    if (tail > 10 && tail < 20) return many;
    if (last === 1) return one;
    if (last >= 2 && last <= 4) return few;
    return many;
  }
}
