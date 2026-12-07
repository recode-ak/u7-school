/** Короткие имена дней недели, с воскресенья — как `getUTCDay`. */
const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'] as const;

/**
 * Календарный день места беседы (`YYYY-MM-DD`) словами: «01.12.2026»,
 * «вт, 01.12.2026», «вт, 01.12». День уже местный — зона не нужна.
 */
export class CalendarDayText {
  private constructor(
    private readonly year: string,
    private readonly month: string,
    private readonly day: string,
    private readonly weekday: string,
  ) {}

  static of(date: string): CalendarDayText {
    const [year = '', month = '', day = ''] = date.split('-');
    const weekday = WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()] ?? '';
    return new CalendarDayText(year, month, day, weekday);
  }

  /** «01.12.2026». */
  date(): string {
    return `${this.day}.${this.month}.${this.year}`;
  }

  /** «вт, 01.12.2026». */
  full(): string {
    return `${this.weekday}, ${this.date()}`;
  }

  /** «вт, 01.12» — строка дня внутри недели. */
  short(): string {
    return `${this.weekday}, ${this.day}.${this.month}`;
  }
}
