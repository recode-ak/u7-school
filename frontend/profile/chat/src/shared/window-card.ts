import { type TextBuilder, type ViewOption, ViewRows } from 'dmg-ui/chat-ui';

/**
 * Общее окон участия («Менторство», «Авторство»): заголовок
 * окна: строка с номером карточки и ряды кнопок — листание одним рядом, другие окна —
 * другим. Номер показан, только когда есть что листать.
 *
 * @see ./window-card.test.ts
 */
export class WindowCard {
  private constructor() {}

  /**
   * Подпись карточки в одной строке с названием: «<noun> N из M:» при
   * листании, иначе «<noun>:» не нужен — пустая строка, название идёт без номера.
   */
  static counter(noun: string, index: number, total: number): string {
    return total > 1 ? `${noun} ${index + 1} из ${total}:` : '';
  }

  /**
   * Первая строка карточки: подпись жирным и название после неё; подписи нет
   * (карточка одна) — название одно.
   */
  static titleLine(text: TextBuilder, counter: string, title: string): void {
    if (counter !== '') text.bold(counter).text(' ');
    text.text(title);
  }

  /**
   * Кнопки окна: «◀️ Пред.» и «След. ▶️» рядом, кнопки самой карточки
   * (`card`, если есть) рядом, кнопки окон рядом.
   */
  static rows(
    options: readonly ViewOption[],
    card: readonly string[] = [],
  ): readonly ViewOption[] {
    const rows = ViewRows.of(options).join('pages', ['prev', 'next']);
    return (card.length === 0 ? rows : rows.join('card', card)).join(
      'windows',
      ['study', 'mentoring', 'authoring'],
    ).options;
  }
}
