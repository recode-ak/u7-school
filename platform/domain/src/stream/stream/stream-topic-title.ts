/** Метка завершённого потока: пакет режет название с хвоста, метка идёт первой. */
const FINISHED_MARK = '🏁';

/**
 * Название темы потока в группе студентов — название потока как есть (по
 * умолчанию «{модуль} - {номер}»), у завершённого — «🏁 » в начале. Даты в
 * названии нет: старт и место — в приветствии темы. Своей обрезки нет —
 * лимит держит `CommunityTopics`.
 */
export class StreamTopicTitle {
  private constructor(private readonly title: string) {}

  /** Название темы по названию потока. */
  static of(title: string): StreamTopicTitle {
    return new StreamTopicTitle(title);
  }

  /** Тема при создании: название потока. */
  text(): string {
    return this.title;
  }

  /** Тема завершённого потока: метка «🏁 » в начале, без удвоения. */
  finished(): string {
    return this.title.startsWith(FINISHED_MARK)
      ? this.title
      : `${FINISHED_MARK} ${this.title}`;
  }
}
