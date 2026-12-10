import { TextBuilder, type ViewOption, ViewRows } from 'dmg-ui/chat-ui';

/**
 * Общее окон участия («Студенчество», «Менторство», «Авторство»): заголовок
 * окна с номером карточки и ряды кнопок — листание одним рядом, другие окна —
 * другим. Номер показан, только когда есть что листать.
 *
 * @see ./window-card.test.ts
 */
export class WindowCard {
  private constructor() {}

  /** Заголовок окна и, при листании, «<noun> N из M» строкой ниже. */
  static head(
    label: string,
    noun: string,
    index: number,
    total: number,
  ): TextBuilder {
    const text = new TextBuilder().bold(label);
    if (total > 1) text.line().text(`${noun} ${index + 1} из ${total}`);
    return text;
  }

  /** Кнопки окна: «◀️ Пред.» и «След. ▶️» рядом, кнопки окон рядом. */
  static rows(options: readonly ViewOption[]): readonly ViewOption[] {
    return ViewRows.of(options)
      .join('pages', ['prev', 'next'])
      .join('windows', ['study', 'mentoring', 'authoring']).options;
  }
}
