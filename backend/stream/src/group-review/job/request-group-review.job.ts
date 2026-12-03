import {
  type AlumniDue,
  AlumniReviewDqs,
  GroupReviewAr,
  RequestGroupReviewJobDef,
  SchoolDay,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type DomainError, ok, type Result } from 'dmg-core';
import {
  JobFromDef,
  type JobReport,
  type JobRun,
  type UnitOfWork,
} from 'dmg-core/app';
import { GroupFactsCollector } from '../../group-participant/group-facts.collector';
import type { StreamDeps } from '../../stream.module';
import { GroupReviewId } from '../group-review-id';

/** Круг и число людей в вопросе: одна запись на прогон, одно событие (В7). */
type Round = {
  readonly review: GroupReviewAr | undefined;
  readonly count: number;
};

/**
 * Пересмотр выпускников (Ф7, В8): круг школы из репозитория или новый в
 * памяти, кандидаты — `GroupFactsCollector`, о ком спросить — `AlumniReviewDqs`
 * с меткой прошлого вопроса. Спрашивать некого — прогон пуст: запись не
 * создаётся, события нет. Иначе одна UoW пишет метку круга и публикует одно
 * событие `requested { count }`; сбой записи — `failed` в отчёте, следующий
 * прогон повторит (событие не теряется молча).
 */
export class RequestGroupReviewJob extends JobFromDef<
  typeof RequestGroupReviewJobDef,
  StreamDeps
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(RequestGroupReviewJobDef, deps, module);
  }

  protected async run(job: JobRun): Promise<JobReport> {
    const review = await this.resolve.reviews.findById(this.reviewId());
    const toAsk = await this.toAsk(review);
    const rounds: readonly Round[] =
      toAsk.length === 0 ? [] : [{ review, count: toAsk.length }];
    return job.forEach(rounds, (round, uow) => this.request(round, uow));
  }

  /** О ком спросить в этом прогоне: срок пересмотра и метка прошлого вопроса. */
  private async toAsk(review: GroupReviewAr | undefined): Promise<AlumniDue[]> {
    const candidates = await new GroupFactsCollector(
      this.resolve,
    ).alumniCandidates();
    return new AlumniReviewDqs(candidates, {
      day: new SchoolDay(this.resolve.schoolZone),
      months: this.resolve.alumniReviewMonths,
    }).toAsk(this.now(), review?.lastRequestedAt());
  }

  /** Отметить вопрос: круг создаётся в прогоне, если его ещё нет (В7). */
  private async request(
    { review, count }: Round,
    uow: UnitOfWork,
  ): Promise<Result<void, DomainError>> {
    const round =
      review === undefined
        ? GroupReviewAr.create({ uuid: this.reviewId() }, this.now())
        : ok(review);
    if (!round.ok) return round;
    const asked = round.value.request(count, this.now());
    if (!asked.ok) return asked;
    if (asked.value === 'unchanged') return ok();
    uow.register(round.value, this.resolve.reviews);
    return ok();
  }

  private reviewId(): string {
    return GroupReviewId.of(this.resolve.schoolId);
  }
}
