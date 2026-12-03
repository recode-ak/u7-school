import {
  StreamNumeratorAr,
  StreamNumeratorArDef,
  type StreamNumeratorState,
} from '@u7-scl/domain/stream';
import { MemoryRepo } from 'dmg-core/testing';
import type { StreamNumeratorRepo } from './stream-numerator.repo';

/**
 * Фейк порта `StreamNumeratorRepo` для тестов UC: нумератор — память базы,
 * `findById` отдаёт запись по id школы.
 */
export class StreamNumeratorRepoFake
  extends MemoryRepo<StreamNumeratorAr, StreamNumeratorState>
  implements StreamNumeratorRepo
{
  constructor() {
    super(StreamNumeratorArDef, StreamNumeratorAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
}
