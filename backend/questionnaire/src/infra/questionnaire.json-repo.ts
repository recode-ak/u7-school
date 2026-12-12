import {
  QuestionnaireAr,
  QuestionnaireArDef,
  type QuestionnaireState,
} from '@o-scl/domain/questionnaire';
import { JsonFile, type StoredRecord, VersionedRepository } from 'dmg-core/app';
import * as v from 'valibot';
import type {
  QuestionnaireFilter,
  QuestionnaireIdle,
  QuestionnaireKind,
  QuestionnaireRepo,
} from '../questionnaire/questionnaire.repo';

const Rows = v.array(QuestionnaireArDef.state);

/**
 * Анкеты в JSON-файле: массив снапшотов. Только хранение — запись разбирает
 * `QuestionnaireArDef.state` (он же дописывает `updatedAt`/`version`, D-36), агрегат восстанавливает
 * `QuestionnaireAr.restore`. Битая запись — исключение, файл не
 * перезаписывается. Первая запись переписывает весь файл в новом формате.
 * Запись — через `JsonFile` (D-118).
 */
export class QuestionnaireJsonRepo
  extends VersionedRepository<QuestionnaireAr>
  implements QuestionnaireRepo
{
  readonly aggregate = QuestionnaireArDef;

  private readonly file: JsonFile;

  constructor(filePath: string) {
    super();
    this.file = new JsonFile(filePath);
  }

  async findById(uuid: string): Promise<QuestionnaireAr | undefined> {
    const row = (await this.rows()).find((r) => r.uuid === uuid);
    return row && QuestionnaireAr.restore(row);
  }

  async findByRespondent(
    userId: string,
    { status, kind, courseId }: QuestionnaireFilter = {},
  ): Promise<QuestionnaireAr[]> {
    return (await this.rows())
      .filter(
        (r) =>
          r.respondentId === userId &&
          (status === undefined || r.status === status) &&
          (kind === undefined || r.kind === kind) &&
          (courseId === undefined || r.ownerInfo.courseId === courseId),
      )
      .map(QuestionnaireAr.restore);
  }

  async findIdle({
    idleMs,
    at,
    kinds,
  }: QuestionnaireIdle): Promise<QuestionnaireAr[]> {
    const rows = (await this.rows()).filter(
      (r) => kinds === undefined || kinds.includes(r.kind),
    );
    return rows
      .map(QuestionnaireAr.restore)
      .filter((ar) => ar.isOpen() && ar.idleFor(at) >= idleMs);
  }

  async findInProgress(
    kinds?: readonly QuestionnaireKind[],
  ): Promise<QuestionnaireAr[]> {
    return (await this.rows())
      .filter(
        (r) =>
          r.status === 'in_progress' &&
          (kinds === undefined || kinds.includes(r.kind)),
      )
      .map(QuestionnaireAr.restore);
  }

  protected async stored(uuid: string): Promise<StoredRecord | undefined> {
    return (await this.rows()).find((r) => r.uuid === uuid);
  }

  protected async write(ar: QuestionnaireAr): Promise<void> {
    const rows = await this.rows();
    const snapshot = ar.snapshot();
    const at = rows.findIndex((r) => r.uuid === ar.uuid);
    if (at === -1) rows.push(snapshot);
    else rows[at] = snapshot;
    await this.file.write(rows);
  }

  private async rows(): Promise<QuestionnaireState[]> {
    const raw = await this.file.read();
    return raw === undefined ? [] : v.parse(Rows, raw);
  }
}
