import { LessonAr, LessonArDef, type LessonState } from '@u7-scl/domain/course';
import { JsonFile, type StoredRecord, VersionedRepository } from 'dmg-core/app';
import * as v from 'valibot';
import type { LessonRepo } from '../lesson/lesson.repo';

const Rows = v.array(LessonArDef.state);

/**
 * Уроки в JSON-файле: массив снапшотов. Только хранение — запись разбирает
 * `LessonArDef.state`, битая запись — исключение, файл не перезаписывается.
 * Запись — через `JsonFile` (D-118).
 */
export class LessonJsonRepo
  extends VersionedRepository<LessonAr>
  implements LessonRepo
{
  readonly aggregate = LessonArDef;

  private readonly file: JsonFile;

  constructor(filePath: string) {
    super();
    this.file = new JsonFile(filePath);
  }

  async findById(uuid: string): Promise<LessonAr | undefined> {
    const row = (await this.rows()).find((r) => r.uuid === uuid);
    return row && LessonAr.restore(row);
  }

  async findByIds(ids: readonly string[]): Promise<LessonAr[]> {
    const wanted = new Set(ids);
    return (await this.rows())
      .filter((r) => wanted.has(r.uuid))
      .map(LessonAr.restore);
  }

  protected async stored(uuid: string): Promise<StoredRecord | undefined> {
    return (await this.rows()).find((r) => r.uuid === uuid);
  }

  protected async write(ar: LessonAr): Promise<void> {
    const rows = await this.rows();
    const snapshot = ar.snapshot();
    const at = rows.findIndex((r) => r.uuid === ar.uuid);
    if (at === -1) rows.push(snapshot);
    else rows[at] = snapshot;
    await this.file.write(rows);
  }

  private async rows(): Promise<LessonState[]> {
    const raw = await this.file.read();
    return raw === undefined ? [] : v.parse(Rows, raw);
  }
}
