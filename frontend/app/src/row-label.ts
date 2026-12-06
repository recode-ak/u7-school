/** Предел подписи строки-кнопки беседы, знаки: длиннее Telegram обрезает сам. */
export const ROW_LABEL_LIMIT = 44;

/**
 * Подпись строки списка в кнопке беседы: длиннее предела — обрезана по знаку,
 * последний знак «…». Общая для строк каталога потоков, «Участников без
 * основания» и «Моих потоков»: значок, префикс и имя в подписи собирает код экрана, класс только
 * укладывает её в предел. Знаки считаются символами, а не байтами: эмодзи не
 * ломаются.
 */
export class RowLabel {
  private constructor() {}

  static fit(label: string): string {
    const chars = [...label];
    return chars.length <= ROW_LABEL_LIMIT
      ? chars.join('')
      : `${chars.slice(0, ROW_LABEL_LIMIT - 1).join('')}…`;
  }
}
