import {
  ALUMNI_REVIEW_BATCH,
  type AlumniCandidate,
  AlumniReviewDqs,
  ListAlumniReviewUcDef,
  SchoolDay,
  type StreamModuleDef,
  type StudentView,
} from '@u7-scl/domain/stream';
import type { Timestamp } from 'dmg-core';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import { GroupFactsCollector } from '../../group-participant/group-facts.collector';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof ListAlumniReviewUcDef>;
type Loaded = Record<string, never>;
type Fetched = { readonly candidates: readonly AlumniCandidate[] };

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
  StreamUser,
  Fetched
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListAlumniReviewUcDef, deps, module);
  }

  protected async load() {
    return ok({});
  }

  /** Кандидаты — после права: чужому организатору выборка не нужна и не подсказывает. */
  protected override async fetch() {
    const candidates = await new GroupFactsCollector(
      this.resolve,
    ).alumniCandidates();
    return ok({ candidates });
  }

  protected async execute(
    _: Input,
    { candidates }: Loaded & Fetched,
    __: UnitOfWork,
  ) {
    const months = this.resolve.alumniReviewMonths;
    const due = new AlumniReviewDqs(candidates, {
      day: new SchoolDay(this.resolve.schoolZone),
      months,
    })
      .due(this.now())
      .slice(0, ALUMNI_REVIEW_BATCH);

    const rows: Row[] = due.map((one) => {
      const view = one.record.view();
      return {
        userId: one.userId,
        streamId: view.streamId,
        lastStudiedAt: one.lastStudiedAt,
        // Запись без `completionDetails` (старые данные, D-36) — «не решил»
        nextPreference: view.completionDetails?.nextPreference ?? 'undecided',
      };
    });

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
}
