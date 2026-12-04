import { StreamAr, StreamArDef, type StreamState } from '@u7-scl/domain/stream';
import type { Timestamp } from 'dmg-core';
import { MemoryRepo } from 'dmg-core/testing';
import type { StreamFilter, StreamRepo } from './stream.repo';

/**
 * Фейк порта `StreamRepo` для тестов UC: запись — память базы, `findById` —
 * по uuid из памяти, выборки — ответ, который задаёт тест присваиванием поля.
 */
export class StreamRepoFake
  extends MemoryRepo<StreamAr, StreamState>
  implements StreamRepo
{
  constructor() {
    super(StreamArDef, StreamAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
  findByIds = async (ids: readonly string[]) =>
    ids.flatMap((id: string) => {
      const stream = this.restored(id);
      return stream === undefined ? [] : [stream];
    });
  findAll = this.unanswered<[filter?: StreamFilter], StreamAr[]>('findAll');

  /** Срок темы — вопрос Ar (`isTopicDue`), не поля снимка. */
  findTopicsDue = async (at: Timestamp): Promise<StreamAr[]> =>
    this.where(() => true).filter((stream) => stream.isTopicDue(at));

  /** Пора ли напомнить — вопрос Ar (`isTopicAnnounceDue`). */
  findTopicsToAnnounce = async (at: Timestamp): Promise<StreamAr[]> =>
    this.where(() => true).filter((stream) => stream.isTopicAnnounceDue(at));
}
