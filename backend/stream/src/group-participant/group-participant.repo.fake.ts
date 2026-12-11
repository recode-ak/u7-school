import {
  GroupParticipantAr,
  GroupParticipantArDef,
  type GroupParticipantState,
} from '@u7-scl/domain/stream';
import { MemoryRepo } from 'dmg-core/testing';
import type { GroupParticipantRepo } from './group-participant.repo';

/**
 * Фейк порта `GroupParticipantRepo` для тестов UC: записи — память базы,
 * `findOutsiders` — те, у кого есть запись о входе в обход (исключённые
 * тоже: кто виден в списке, решает `GroupOutsidersDqs`).
 */
export class GroupParticipantRepoFake
  extends MemoryRepo<GroupParticipantAr, GroupParticipantState>
  implements GroupParticipantRepo
{
  constructor() {
    super(GroupParticipantArDef, GroupParticipantAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);

  findOutsiders = async (): Promise<GroupParticipantAr[]> =>
    this.where((state) => state.outsider !== undefined);

  findPendingRequests = async (): Promise<GroupParticipantAr[]> =>
    this.where((state) => state.request !== undefined).filter((p) =>
      p.isJoinPending(),
    );
}
