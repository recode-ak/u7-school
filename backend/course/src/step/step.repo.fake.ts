import { StepAr, StepArDef, type StepState } from '@u7-scl/domain/course';
import { MemoryRepo } from 'dmg-core/testing';
import type { StepRepo } from './step.repo';

/**
 * Фейк порта `StepRepo` для тестов UC: запись — память базы, `findByIds` —
 * `where` по uuid: порядок вставки, как порядок файла у настоящего (сверяет
 * `RepoContract`, D-128). Тест может подменить `findByIds` присваиванием.
 */
export class StepRepoFake
  extends MemoryRepo<StepAr, StepState>
  implements StepRepo
{
  constructor() {
    super(StepArDef, StepAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
  findByIds = async (ids: readonly string[]) =>
    this.where((s) => ids.includes(s.uuid));
}
