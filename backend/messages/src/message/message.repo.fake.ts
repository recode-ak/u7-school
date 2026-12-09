import { MessageAr, MessageArDef } from '@u7-scl/domain/messages';
import type { StateOf } from 'dmg-core';
import { MemoryRepo } from 'dmg-core/testing';
import type { MessageRepo } from './message.repo';

/**
 * Фейк порта `MessageRepo` для тестов UC/ER/Job: запись — память базы,
 * `findById` — по uuid из памяти. Выборки порта (`find*`) — через
 * `this.unanswered`: ответ задаёт тест присваиванием поля.
 */
export class MessageRepoFake
  extends MemoryRepo<MessageAr, StateOf<typeof MessageArDef>>
  implements MessageRepo
{
  constructor() {
    super(MessageArDef, MessageAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
}
