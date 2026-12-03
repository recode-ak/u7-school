/** День школы `ГГГГ-ММ-ДД` для текста: `ДД.ММ.ГГГГ`. */
export class DayText {
  private constructor() {}

  static format(day: string): string {
    const [year, month, date] = day.split('-');
    return `${date}.${month}.${year}`;
  }
}
