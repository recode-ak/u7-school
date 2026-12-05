import {
  GroupReviewAr,
  GroupReviewArDef,
  type GroupReviewState,
} from '@u7-scl/domain/stream';
import { JsonFile, type StoredRecord, VersionedRepository } from 'dmg-core/app';
import * as v from 'valibot';
import type { GroupReviewRepo } from '../group-review/group-review.repo';

const Rows = v.array(GroupReviewArDef.state);

/**
 * Круг пересмотра выпускников в JSON-файле: массив снапшотов, одна запись на
 * школу. Только хранение — запись разбирает `GroupReviewArDef.state` (он же
 * дописывает `updatedAt`/`version`, D-36), агрегат восстанавливает
 * `GroupReviewAr.restore`. Битая запись — исключение, файл не перезаписывается.
 * Запись — через `JsonFile` (D-118).
 */
export class GroupReviewJsonRepo
  extends VersionedRepository<GroupReviewAr>
  implements GroupReviewRepo
{
  readonly aggregate = GroupReviewArDef;

  private readonly file: JsonFile;

  constructor(filePath: string) {
    super();
    this.file = new JsonFile(filePath);
  }

  async findById(uuid: string): Promise<GroupReviewAr | undefined> {
    const row = (await this.rows()).find((r) => r.uuid === uuid);
    return row && GroupReviewAr.restore(row);
  }

  protected async stored(uuid: string): Promise<StoredRecord | undefined> {
    return (await this.rows()).find((r) => r.uuid === uuid);
  }

  protected async write(ar: GroupReviewAr): Promise<void> {
    const rows = await this.rows();
    const snapshot = ar.snapshot();
    const at = rows.findIndex((r) => r.uuid === ar.uuid);
    if (at === -1) rows.push(snapshot);
    else rows[at] = snapshot;
    await this.file.write(rows);
  }

  private async rows(): Promise<GroupReviewState[]> {
    const raw = await this.file.read();
    return raw === undefined ? [] : v.parse(Rows, raw);
  }
}
