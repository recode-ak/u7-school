import type { ReadonlyAr } from 'dmg-core';
import { GroupBasesDqs } from './group-bases.dqs';
import type { StreamAr } from './stream/stream.ar';
import type { TopicLeaverCandidate } from './stream-topic-leavers.types';
import { STUDENT_GROUP_KEY } from './student-group.const';
import type { GroupMemberTarget } from './student-group.types';

/**
 * DQS «выпускники потока без основания после удаления темы» (Ф6, В8, П-4):
 * исключение — если темы уже нет (`toExclude`), предупреждение — и при живой
 * теме, и без неё (`toWarn`): выпускнику без основания «Что дальше?» иначе не
 * откроется. Набор «тема удалена» = факты кандидата ∪ {поток}: удалённая тема
 * этого потока снимает основание `graduate` у всех его выпускников. Основания
 * решает `GroupBasesDqs`; порядок ответа — порядок кандидатов.
 *
 * @see stream-topic-leavers.dqs.test.ts — ветки предупреждения и исключения
 */
export class StreamTopicLeaversDqs {
  constructor(
    private readonly stream: ReadonlyAr<StreamAr> | undefined,
    private readonly candidates: readonly TopicLeaverCandidate[],
  ) {}

  /** Цели исключения из группы студентов; тема жива или потока нет — пусто. */
  toExclude(): GroupMemberTarget[] {
    if (this.stream?.isTopicRemoved() !== true) return [];
    return this.losers().map((one) => ({
      community: STUDENT_GROUP_KEY,
      person: one.userId,
    }));
  }

  /** Кого предупредить до удаления темы — пользователи без основания. */
  toWarn(): string[] {
    if (this.stream === undefined) return [];
    return this.losers().map((one) => one.userId);
  }

  /** Кандидаты, у которых без основания этого потока не остаётся другого. */
  private losers(): TopicLeaverCandidate[] {
    const streamId = this.stream?.uuid;
    return this.candidates.filter((one) => !this.keepsBasis(one, streamId));
  }

  private keepsBasis(
    candidate: TopicLeaverCandidate,
    streamId: string | undefined,
  ): boolean {
    const removed =
      streamId === undefined
        ? candidate.facts.removedTopicStreamIds
        : new Set([...candidate.facts.removedTopicStreamIds, streamId]);
    return new GroupBasesDqs(candidate.records, {
      ...candidate.facts,
      removedTopicStreamIds: removed,
    }).hasBasis();
  }
}
