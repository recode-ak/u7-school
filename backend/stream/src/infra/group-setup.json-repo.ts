import {
  GroupSetupAr,
  GroupSetupArDef,
  type GroupSetupState,
} from '@u7-scl/domain/stream';
import { JsonFile, type StoredRecord, VersionedRepository } from 'dmg-core/app';
import * as v from 'valibot';
import type { GroupSetupRepo } from '../group-setup/group-setup.repo';

const Rows = v.array(GroupSetupArDef.state);

/**
 * Настройка группы студентов в JSON-файле: массив снапшотов, одна запись на
 * школу. Только хранение — запись разбирает `GroupSetupArDef.state` (он же
 * дописывает `updatedAt`/`version`, D-36), агрегат восстанавливает
 * `GroupSetupAr.restore`. Битая запись — исключение, файл не перезаписывается.
 * Запись — через `JsonFile` (D-118).
 */
export class GroupSetupJsonRepo
  extends VersionedRepository<GroupSetupAr>
  implements GroupSetupRepo
{
  readonly aggregate = GroupSetupArDef;

  private readonly file: JsonFile;

  constructor(filePath: string) {
    super();
    this.file = new JsonFile(filePath);
  }

  async findById(uuid: string): Promise<GroupSetupAr | undefined> {
    const row = (await this.rows()).find((r) => r.uuid === uuid);
    return row && GroupSetupAr.restore(row);
  }

  protected async stored(uuid: string): Promise<StoredRecord | undefined> {
    return (await this.rows()).find((r) => r.uuid === uuid);
  }

  protected async write(ar: GroupSetupAr): Promise<void> {
    const rows = await this.rows();
    const snapshot = ar.snapshot();
    const at = rows.findIndex((r) => r.uuid === ar.uuid);
    if (at === -1) rows.push(snapshot);
    else rows[at] = snapshot;
    await this.file.write(rows);
  }

  private async rows(): Promise<GroupSetupState[]> {
    const raw = await this.file.read();
    return raw === undefined ? [] : v.parse(Rows, raw);
  }
}
