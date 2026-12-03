import {
  EnrollmentAttemptAr,
  EnrollmentAttemptArDef,
  type EnrollmentAttemptState,
} from '@u7-scl/domain/stream';
import { type StoredRecord, VersionedRepository } from 'dmg-core/app';
import * as v from 'valibot';
import type { EnrollmentAttemptRepo } from '../enrollment-attempt/enrollment-attempt.repo';

const Rows = v.array(EnrollmentAttemptArDef.state);

/**
 * Попытки кодового слова в JSON-файле: массив снапшотов. Только хранение —
 * запись разбирает `EnrollmentAttemptArDef.state` (он же дописывает
 * `updatedAt`/`version`, D-36), агрегат восстанавливает `EnrollmentAttemptAr`.
 * Битая запись — исключение, файл не перезаписывается.
 */
export class EnrollmentAttemptJsonRepo
  extends VersionedRepository<EnrollmentAttemptAr>
  implements EnrollmentAttemptRepo
{
  readonly aggregate = EnrollmentAttemptArDef;

  constructor(private readonly filePath: string) {
    super();
  }

  async findByPair(
    userId: string,
    streamId: string,
  ): Promise<EnrollmentAttemptAr | undefined> {
    const rows = await this.rows();
    const pair = rows.filter(
      (row) => row.userId === userId && row.streamId === streamId,
    );
    // Гонка двух первых неудач могла оставить две записи пары: берём новее
    const latest = pair.sort((a, b) => b.version - a.version)[0];
    return latest && EnrollmentAttemptAr.restore(latest);
  }

  protected async stored(uuid: string): Promise<StoredRecord | undefined> {
    return (await this.rows()).find((row) => row.uuid === uuid);
  }

  protected async write(ar: EnrollmentAttemptAr): Promise<void> {
    const rows = await this.rows();
    const snapshot = ar.snapshot();
    const at = rows.findIndex((row) => row.uuid === ar.uuid);
    if (at === -1) rows.push(snapshot);
    else rows[at] = snapshot;
    await Bun.write(this.filePath, JSON.stringify(rows, undefined, 2));
  }

  private async rows(): Promise<EnrollmentAttemptState[]> {
    const file = Bun.file(this.filePath);
    if (!(await file.exists())) return [];
    return v.parse(Rows, await file.json());
  }
}
