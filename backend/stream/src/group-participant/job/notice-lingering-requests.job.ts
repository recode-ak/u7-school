import {
  NoticeLingeringRequestsJobDef,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import { JobFromDef, type JobReport, type JobRun } from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

/**
 * Задержка заявки в группу: ждущие заявки — из репозитория, «пора сказать» —
 * решает `GroupParticipantAr.noticeLinger`. Один `now()` на прогон; шаг на
 * заявку в своей UoW: пометка и событие пишутся вместе, сбой записи — `failed`
 * в отчёте, следующий прогон повторит (не задвоит). `unchanged` — ничего не
 * регистрируется.
 *
 * @see group-participant/job/notice-lingering-requests.job.test.ts
 */
export class NoticeLingeringRequestsJob extends JobFromDef<
  typeof NoticeLingeringRequestsJobDef,
  StreamDeps
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(NoticeLingeringRequestsJobDef, deps, module);
  }

  protected async run(job: JobRun): Promise<JobReport> {
    const at = this.now();
    const pending = await this.resolve.participants.findPendingRequests();
    return job.forEach(pending, async (participant, uow) => {
      const noticed = participant.noticeLinger(at);
      if (!noticed.ok) return noticed;
      if (noticed.value === 'unchanged') return ok();
      uow.register(participant, this.resolve.participants);
      return ok();
    });
  }
}
