import {
  AlumniReviewDqs,
  GroupReviewAr,
  RequestGroupReviewJobDef,
  SchoolDay,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type DomainError, ok, type Result, type Timestamp } from 'dmg-core';
import {
  JobFromDef,
  type JobReport,
  type JobRun,
  type UnitOfWork,
} from 'dmg-core/app';
import { GroupFactsCollector } from '../../group-participant/group-facts.collector';
import type { StreamDeps } from '../../stream.module';
import { GroupReviewId } from '../group-review-id';

/** Круг, число людей в вопросе и момент прогона: одна запись на прогон, одно событие (В7). */
type Round = {
  readonly review: GroupReviewAr | undefined;
  readonly count: number;
  readonly at: Timestamp;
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
    // Один «сейчас» на прогон: отбор, метка круга и событие — на одном моменте
    const at = this.now();
    const review = await this.resolve.groupReviews.findById(this.reviewId());
    const candidates = await new GroupFactsCollector(
      this.resolve,
    ).alumniCandidates();
    const dqs = new AlumniReviewDqs(candidates, {
      day: new SchoolDay(this.resolve.schoolZone),
      months: this.resolve.alumniReviewMonths,
    });
    // Спрашиваем, если есть о ком по метке прошлого вопроса; число в вопросе —
    // весь список экрана (`due`), чтобы оно совпадало с тем, что откроется.
    const rounds: readonly Round[] =
      dqs.toAsk(at, review?.lastRequestedAt()).length === 0
        ? []
        : [{ review, count: dqs.due(at).length, at }];
    return job.forEach(rounds, (round, uow) => this.request(round, uow));
  }

  /** Отметить вопрос: круг создаётся в прогоне, если его ещё нет (В7). */
  private async request(
    { review, count, at }: Round,
    uow: UnitOfWork,
  ): Promise<Result<void, DomainError>> {
    const round =
      review === undefined
        ? GroupReviewAr.create({ uuid: this.reviewId() }, at)
        : ok(review);
    if (!round.ok) return round;
    const asked = round.value.request(count, at);
    if (!asked.ok) return asked;
    if (asked.value === 'unchanged') return ok();
    uow.register(round.value, this.resolve.groupReviews);
    return ok();
  }

  private reviewId(): string {
    return GroupReviewId.of(this.resolve.schoolId);
  }
}
