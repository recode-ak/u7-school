import { err, type Result } from 'dmg-core';
import type { StreamTopicsPort, TopicOutcome } from './stream-topics.types';

/** До привязки адаптера тем нет — как поток без темы. */
const refused = <T>(): Result<T, { reason: 'rejected' }> =>
  err({ reason: 'rejected' });

/**
 * Держатель порта тем (Ф6, В4): сборка создаёт его до адаптера бота, поэтому
 * ER и Job получают порт сразу, а адаптер привязывается позже. До привязки
 * все вызовы отказывают `rejected` — поток без темы норма, а не сбой. Второй
 * `bind` — дефект сборки: исключение.
 */
export class StreamTopicsSlot implements StreamTopicsPort {
  private port: StreamTopicsPort | undefined;

  /** Привязать адаптер; повторная привязка — дефект сборки. */
  bind(port: StreamTopicsPort): void {
    if (this.port !== undefined) {
      throw new Error('StreamTopicsSlot: адаптер уже привязан');
    }
    this.port = port;
  }

  async create(title: string): Promise<TopicOutcome<string>> {
    return this.port === undefined ? refused() : this.port.create(title);
  }

  async rename(topic: string, title: string): Promise<TopicOutcome<void>> {
    return this.port === undefined ? refused() : this.port.rename(topic, title);
  }

  async remove(topic: string): Promise<TopicOutcome<void>> {
    return this.port === undefined ? refused() : this.port.remove(topic);
  }
}
