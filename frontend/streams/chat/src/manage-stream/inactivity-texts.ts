import type { DayForms } from './inactivity-texts.types';

const DAYS: DayForms = ['день', 'дня', 'дней'];

/**
 * Речевые куски сообщений о бездействии: дни без активности и имя студента.
 * Форму дней решают две последние цифры: 11–14 — множества, иначе 1 —
 * «один», 2–4 — «два», 0 и 5–9 — множества. Имени может не быть — профиль
 * студента не найден, тогда остаётся слово «Студент».
 */
export class InactivityTexts {
  private constructor() {}

  /** Число полных дней с формой: «7 дней». */
  static days(count: number): string {
    const tail = Math.abs(count) % 100;
    const last = tail % 10;
    const form =
      tail > 10 && tail < 20
        ? DAYS[2]
        : last === 1
          ? DAYS[0]
          : last >= 2 && last <= 4
            ? DAYS[1]
            : DAYS[2];
    return `${count} ${form}`;
  }

  /** Кто именно: «Студент Иван Студентов»; имени нет — просто «Студент». */
  static student(name: string | undefined): string {
    return name === undefined ? 'Студент' : `Студент ${name}`;
  }
}
