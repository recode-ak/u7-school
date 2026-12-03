import { ok } from 'dmg-core';
import type { StreamTopicsPort, TopicOutcome } from './stream-topics.types';

/**
 * Вызов порта тем в порядке обращения — журнал фейка: `create` (название),
 * `rename` (ссылка и название), `remove` (ссылка).
 */
export type TopicCall =
  | { readonly op: 'create'; readonly title: string }
  | { readonly op: 'rename'; readonly topic: string; readonly title: string }
  | { readonly op: 'remove'; readonly topic: string };

/** Ответ фейка: значение или промис — тест задаёт исход присваиванием. */
type Answer<T> = TopicOutcome<T> | Promise<TopicOutcome<T>>;

/** Ссылка на тему, которую фейк отдаёт без ответа теста. */
const DEFAULT_HANDLE = '-1000000000000:1';

/**
 * Фейк порта тем для тестов ER и Job (Ф6, В4): журнал вызовов `calls` и
 * исходы `*Outcome`, которые задаёт тест. По умолчанию создание удаётся со
 * ссылкой `DEFAULT_HANDLE`, переименование и удаление — успех.
 */
export class StreamTopicsFake implements StreamTopicsPort {
  readonly calls: TopicCall[] = [];

  createOutcome: (title: string) => Answer<string> = () => ok(DEFAULT_HANDLE);
  renameOutcome: (topic: string, title: string) => Answer<void> = () => ok();
  removeOutcome: (topic: string) => Answer<void> = () => ok();

  async create(title: string): Promise<TopicOutcome<string>> {
    this.calls.push({ op: 'create', title });
    return this.createOutcome(title);
  }

  async rename(topic: string, title: string): Promise<TopicOutcome<void>> {
    this.calls.push({ op: 'rename', topic, title });
    return this.renameOutcome(topic, title);
  }

  async remove(topic: string): Promise<TopicOutcome<void>> {
    this.calls.push({ op: 'remove', topic });
    return this.removeOutcome(topic);
  }
}
