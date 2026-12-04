import {
  GroupSetupAr,
  GroupSetupArDef,
  type GroupSetupState,
} from '@u7-scl/domain/stream';
import { MemoryRepo } from 'dmg-core/testing';
import type { GroupSetupRepo } from './group-setup.repo';

/** Фейк порта `GroupSetupRepo` для тестов Job: запись — память базы. */
export class GroupSetupRepoFake
  extends MemoryRepo<GroupSetupAr, GroupSetupState>
  implements GroupSetupRepo
{
  constructor() {
    super(GroupSetupArDef, GroupSetupAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
}
