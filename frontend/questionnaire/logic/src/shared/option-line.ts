/**
 * Строка варианта анкеты в списке выбора (D-UI-159 `dmg-ui`): подпись, а у
 * отмеченного варианта с уточнением — «Подпись: «уточнение»». Длинное
 * уточнение режется целыми графемами до `LIMIT` с «…»: список остаётся
 * списком, а не пересказом ответа.
 * @see option-line.test.ts
 */
export class OptionLine {
  /** Предел уточнения в строке, графем. */
  static readonly LIMIT = 80;

  private constructor() {}

  static of(label: string, clarification?: string): string {
    if (clarification === undefined || clarification === '') return label;
    return `${label}: «${OptionLine.cut(clarification)}»`;
  }

  private static cut(text: string): string {
    const graphemes = [...new Intl.Segmenter().segment(text)].map(
      (part) => part.segment,
    );
    if (graphemes.length <= OptionLine.LIMIT) return text;
    return `${graphemes.slice(0, OptionLine.LIMIT).join('')}…`;
  }
}
