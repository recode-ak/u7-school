/**
 * Склонение числительных в текстах занятия. Форму слова решают две последние
 * цифры: 11–14 — множественное число, иначе последняя — 1, 2–4, 0 и 5–9.
 */
export class SessionPlural {
  private constructor() {}

  /** Часы в родительном падеже — как после «в течение»: «1 часа», «3 часов», «21 часа». */
  static hours(count: number): string {
    return `${count} ${SessionPlural.form(count, ['часа', 'часов', 'часов'])}`;
  }

  /** Минуты в винительном падеже — как после «через» и в «N минут без действий»: «1 минуту», «5 минут». */
  static minutes(count: number): string {
    return `${count} ${SessionPlural.form(count, ['минуту', 'минуты', 'минут'])}`;
  }

  private static form(
    count: number,
    forms: readonly [string, string, string],
  ): string {
    const tail = Math.abs(count) % 100;
    if (tail > 10 && tail < 20) return forms[2];
    const last = tail % 10;
    if (last === 1) return forms[0];
    if (last >= 2 && last <= 4) return forms[1];
    return forms[2];
  }
}
