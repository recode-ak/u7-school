import {
  StreamNumeratorAr,
  StreamNumeratorArDef,
  type StreamNumeratorState,
} from '@u7-scl/domain/stream';
import { JsonFile, type StoredRecord, VersionedRepository } from 'dmg-core/app';
import * as v from 'valibot';
import type { StreamNumeratorRepo } from '../stream-numerator/stream-numerator.repo';

const Rows = v.array(StreamNumeratorArDef.state);

/**
 * Нумератор потоков школы в JSON-файле: массив снапшотов, одна запись на
 * школу. Только хранение — запись разбирает `StreamNumeratorArDef.state` (он же
 * дописывает `updatedAt`/`version`, D-36), агрегат восстанавливает
 * `StreamNumeratorAr.restore`. Битая запись — исключение, файл не
 * перезаписывается.
 * Запись — через `JsonFile` (D-118).
 */
export class StreamNumeratorJsonRepo
  extends VersionedRepository<StreamNumeratorAr>
  implements StreamNumeratorRepo
{
  readonly aggregate = StreamNumeratorArDef;

  private readonly file: JsonFile;

  constructor(filePath: string) {
    super();
    this.file = new JsonFile(filePath);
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
    await this.file.write(rows);
  }

  private async rows(): Promise<StreamNumeratorState[]> {
    const raw = await this.file.read();
    return raw === undefined ? [] : v.parse(Rows, raw);
  }
}
