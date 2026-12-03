/** День удаления темы потока для текста: `ГГГГ-ММ-ДД` школы → `ДД.ММ.ГГГГ`. */
export class TopicRemovalDay {
  private constructor() {}

  static format(day: string): string {
    const [year, month, date] = day.split('-');
    return `${date}.${month}.${year}`;
  }
}
