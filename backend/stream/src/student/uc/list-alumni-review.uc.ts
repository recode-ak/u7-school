import {
  ALUMNI_REVIEW_BATCH,
  type AlumniCandidate,
  AlumniReviewDqs,
  ListAlumniReviewUcDef,
  SchoolDay,
  type StreamModuleDef,
  type StudentAr,
  type StudentView,
} from '@u7-scl/domain/stream';
import type { ReadonlyAr, Timestamp } from 'dmg-core';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import { GroupFactsCollector } from '../../group-participant/group-facts.collector';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof ListAlumniReviewUcDef>;
type Loaded = { readonly candidates: readonly AlumniCandidate[] };

/** Выбор «что дальше» для строки: тип тот же, что у вида записи. */
type NextPreference = NonNullable<
  StudentView['completionDetails']
>['nextPreference'];

/** Строка человека до подстановки названия потока: поток нужен и для него. */
type Row = {
  readonly userId: string;
  readonly streamId: string;
  readonly lastStudiedAt: Timestamp;
  readonly nextPreference: NextPreference;
};

/**
 * «Пересмотр выпускников» (Ф7, В6, П-3): кандидатов собирает
 * `GroupFactsCollector`, кому пора — решает `AlumniReviewDqs`. Строка — по
 * человеку: последняя запись-выпускник даёт поток и выбор «что дальше»,
 * название потока читается репозиторием потоков. Пачка — `ALUMNI_REVIEW_BATCH`
 * давних первыми; не ответившие остаются в списке следующим запросом.
 */
export class ListAlumniReviewUc extends UseCaseFromDef<
  typeof ListAlumniReviewUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListAlumniReviewUcDef, deps, module);
  }

  protected async load() {
    const candidates = await new GroupFactsCollector(
      this.resolve,
    ).alumniCandidates();
    return ok({ candidates });
  }

  protected async execute(_: Input, { candidates }: Loaded, __: UnitOfWork) {
    const months = this.resolve.alumniReviewMonths;
    const due = new AlumniReviewDqs(candidates, {
      day: new SchoolDay(this.resolve.schoolZone),
      months,
    })
      .due(this.now())
      .slice(0, ALUMNI_REVIEW_BATCH);

    const byUser = new Map(candidates.map((one) => [one.userId, one]));
    const rows: Row[] = [];
    for (const one of due) {
      // В `due` попадают только те, у кого есть живая запись-выпускник:
      // основание без неё не держится (В4).
      const record = this.latest(byUser.get(one.userId)?.records ?? []);
      if (record === undefined) continue;
      const view = record.view();
      rows.push({
        userId: one.userId,
        streamId: view.streamId,
        lastStudiedAt: one.lastStudiedAt,
        // Запись без `completionDetails` (старые данные, D-36) — «не решил»
        nextPreference: view.completionDetails?.nextPreference ?? 'undecided',
      });
    }

    const streams = await this.resolve.streams.findByIds([
      ...new Set(rows.map((row) => row.streamId)),
    ]);
    const titles = new Map(streams.map((one) => [one.uuid, one.view().title]));
    return ok({
      reviewMonths: months,
      alumni: rows.flatMap((row) => {
        const streamTitle = titles.get(row.streamId);
        // Потоки архивируют, но не удаляют: строки без потока не бывает.
        if (streamTitle === undefined) return [];
        return [
          {
            userId: row.userId,
            streamTitle,
            lastStudiedAt: row.lastStudiedAt,
            nextPreference: row.nextPreference,
          },
        ];
      }),
    });
  }

  /** Запись, по которой человек попал в список: последняя с основанием. */
  private latest(
    records: readonly ReadonlyAr<StudentAr>[],
  ): ReadonlyAr<StudentAr> | undefined {
    let latest: ReadonlyAr<StudentAr> | undefined;
    let latestAt: Timestamp | undefined;
    for (const record of records) {
      if (!record.holdsAlumniBasis()) continue;
      const graduated = record.graduatedAt();
      if (graduated === undefined) continue;
      if (latestAt === undefined || graduated > latestAt) {
        latest = record;
        latestAt = graduated;
      }
    }
    return latest;
  }
}
