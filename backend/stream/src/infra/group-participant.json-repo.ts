import {
  GroupParticipantAr,
  GroupParticipantArDef,
  type GroupParticipantState,
} from '@u7-scl/domain/stream';
import { JsonFile, type StoredRecord, VersionedRepository } from 'dmg-core/app';
import * as v from 'valibot';
import type { GroupParticipantRepo } from '../group-participant/group-participant.repo';

const Rows = v.array(GroupParticipantArDef.state);

/**
 * Участники группы студентов в JSON-файле: массив снапшотов. Только хранение —
 * запись разбирает `GroupParticipantArDef.state` (он же дописывает
 * `updatedAt`/`version`, D-36), агрегат восстанавливает
 * `GroupParticipantAr.restore`. Битая запись — исключение, файл не
 * перезаписывается.
 * Запись — через `JsonFile` (D-118).
 */
export class GroupParticipantJsonRepo
  extends VersionedRepository<GroupParticipantAr>
  implements GroupParticipantRepo
{
  readonly aggregate = GroupParticipantArDef;

  private readonly file: JsonFile;

  constructor(filePath: string) {
    super();
    this.file = new JsonFile(filePath);
  }

  async findById(uuid: string): Promise<GroupParticipantAr | undefined> {
    const row = (await this.rows()).find((r) => r.uuid === uuid);
    return row && GroupParticipantAr.restore(row);
  }

  async findOutsiders(): Promise<GroupParticipantAr[]> {
    return this.select((r) => r.outsider !== undefined);
  }

  async findPendingRequests(): Promise<GroupParticipantAr[]> {
    return (await this.select((r) => r.request !== undefined)).filter((p) =>
      p.isJoinPending(),
    );
  }

  protected async stored(uuid: string): Promise<StoredRecord | undefined> {
    return (await this.rows()).find((r) => r.uuid === uuid);
  }

  protected async write(ar: GroupParticipantAr): Promise<void> {
    const rows = await this.rows();
    const snapshot = ar.snapshot();
    const at = rows.findIndex((r) => r.uuid === ar.uuid);
    if (at === -1) rows.push(snapshot);
    else rows[at] = snapshot;
    await this.file.write(rows);
  }

  private async select(
    predicate: (row: GroupParticipantState) => boolean,
  ): Promise<GroupParticipantAr[]> {
    return (await this.rows())
      .filter(predicate)
      .map((row) => GroupParticipantAr.restore(row));
  }

  private async rows(): Promise<GroupParticipantState[]> {
    const raw = await this.file.read();
    return raw === undefined ? [] : v.parse(Rows, raw);
  }
}
