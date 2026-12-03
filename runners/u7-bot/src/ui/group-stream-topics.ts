import type { StreamTopicsPort } from '@u7-scl/assembly';
import { STUDENT_GROUP_KEY } from '@u7-scl/domain/stream/contract';
import { err, ok } from 'dmg-core';
import type { Undelivered } from 'dmg-ui/chat-ui';
import type {
  GroupTopics,
  TopicChanged,
  TopicCreated,
} from './group-stream-topics.types';

/**
 * Адаптер порта тем потоков (Ф6): темы группы студентов школы через
 * `CommunityTopics` пакета. Ключ домена группы знает сам, текущую группу
 * окружения получает параметром. Ссылка на тему — `<chat_id>:<thread_id>`;
 * чужая (после смены группы окружения) — `foreign` без вызова пакета, чтобы не
 * тронуть тему другого чата. Не бросает (ERR-01) и не пишет в лог: сбои
 * пишет пакет (ERR-07).
 */
export class GroupStreamTopics implements StreamTopicsPort {
  constructor(
    private readonly topics: GroupTopics,
    private readonly group: string,
  ) {}

  async create(title: string): Promise<TopicCreated> {
    const created = await this.topics.create(STUDENT_GROUP_KEY, title);
    return created.ok ? created : err(GroupStreamTopics.failure(created.error));
  }

  async rename(topic: string, title: string): Promise<TopicChanged> {
    if (!this.owns(topic)) return err({ reason: 'foreign' });
    const renamed = await this.topics.rename(STUDENT_GROUP_KEY, topic, title);
    return renamed.ok ? ok() : err(GroupStreamTopics.failure(renamed.error));
  }

  async remove(topic: string): Promise<TopicChanged> {
    if (!this.owns(topic)) return err({ reason: 'foreign' });
    const removed = await this.topics.remove(STUDENT_GROUP_KEY, topic);
    return removed.ok ? ok() : err(GroupStreamTopics.failure(removed.error));
  }

  /** Тема этой группы: ссылка начинается с `<группа>:` и номер темы не пуст. */
  private owns(topic: string): boolean {
    const prefix = `${this.group}:`;
    return topic.startsWith(prefix) && topic.length > prefix.length;
  }

  /** Недоставка пакета → причина порта: недоступность остаётся, прочее — отказ. */
  private static failure(undelivered: Undelivered): {
    reason: 'rejected' | 'unavailable';
  } {
    return {
      reason: undelivered.reason === 'unavailable' ? 'unavailable' : 'rejected',
    };
  }
}
