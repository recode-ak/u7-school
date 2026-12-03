import {
  StreamNumeratorAr,
  StreamNumeratorArDef,
  type StreamNumeratorState,
} from '@u7-scl/domain/stream';
import { type StoredRecord, VersionedRepository } from 'dmg-core/app';
import * as v from 'valibot';
import type { StreamNumeratorRepo } from '../stream-numerator/stream-numerator.repo';

const Rows = v.array(StreamNumeratorArDef.state);

/**
 * Нумератор потоков школы в JSON-файле: массив снапшотов, одна запись на
 * школу. Только хранение — запись разбирает `StreamNumeratorArDef.state` (он же
 * дописывает `updatedAt`/`version`, D-36), агрегат восстанавливает
 * `StreamNumeratorAr.restore`. Битая запись — исключение, файл не
 * перезаписывается.
 */
export class StreamNumeratorJsonRepo
  extends VersionedRepository<StreamNumeratorAr>
  implements StreamNumeratorRepo
{
  readonly aggregate = StreamNumeratorArDef;

  constructor(private readonly filePath: string) {
    super();
  }

  async findById(uuid: string): Promise<StreamNumeratorAr | undefined> {
    const row = (await this.rows()).find((r) => r.uuid === uuid);
    return row && StreamNumeratorAr.restore(row);
  }

  protected async stored(uuid: string): Promise<StoredRecord | undefined> {
    return (await this.rows()).find((r) => r.uuid === uuid);
  }

  protected async write(ar: StreamNumeratorAr): Promise<void> {
    const rows = await this.rows();
    const snapshot = ar.snapshot();
    const at = rows.findIndex((r) => r.uuid === ar.uuid);
    if (at === -1) rows.push(snapshot);
    else rows[at] = snapshot;
    await Bun.write(this.filePath, JSON.stringify(rows, undefined, 2));
  }

  private async rows(): Promise<StreamNumeratorState[]> {
    const file = Bun.file(this.filePath);
    if (!(await file.exists())) return [];
    return v.parse(Rows, await file.json());
  }
}
