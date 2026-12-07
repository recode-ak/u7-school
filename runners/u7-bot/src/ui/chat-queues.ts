/**
 * Общая очередь приёма апдейтов на чат: задачи одного чата — по одной, в
 * порядке постановки, разные чаты друг друга не ждут. Сбой задачи уходит её
 * вызывающему, хвост чата исполняется. Отработавший чат из карты удаляется.
 */
export class ChatQueues {
  private readonly tails = new Map<number, Promise<void>>();

  run<T>(chat: number, task: () => Promise<T>): Promise<T> {
    const result = (this.tails.get(chat) ?? Promise.resolve()).then(task);
    const tail: Promise<void> = result.then(
      () => this.release(chat, tail),
      () => this.release(chat, tail),
    );
    this.tails.set(chat, tail);
    return result;
  }

  /** Снимает хвост, если за ним никто не встал. */
  private release(chat: number, tail: Promise<void>): void {
    if (this.tails.get(chat) === tail) this.tails.delete(chat);
  }
}
