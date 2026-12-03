import {
  GroupReviewAr,
  GroupReviewArDef,
  type GroupReviewState,
} from '@u7-scl/domain/stream';
import { MemoryRepo } from 'dmg-core/testing';
import type { GroupReviewRepo } from './group-review.repo';

/**
 * Фейк порта `GroupReviewRepo` для тестов Job: круг — память базы, `findById`
 * отдаёт запись по id школы.
 */
export class GroupReviewRepoFake
  extends MemoryRepo<GroupReviewAr, GroupReviewState>
  implements GroupReviewRepo
{
  constructor() {
    super(GroupReviewArDef, GroupReviewAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
}
