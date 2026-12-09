import { MessageAr, MessageArDef } from '@u7-scl/domain/messages';
import type { StateOf } from 'dmg-core';
import { MemoryRepo } from 'dmg-core/testing';
import type { MessageRepo } from './message.repo';

/** Фейк порта `MessageRepo`; `findById` — по снимкам памяти. */
export class MessageRepoFake
  extends MemoryRepo<MessageAr, StateOf<typeof MessageArDef>>
  implements MessageRepo
{
  constructor() {
    super(MessageArDef, MessageAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
}
