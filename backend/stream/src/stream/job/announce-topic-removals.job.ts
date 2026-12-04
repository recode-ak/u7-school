import {
  AnnounceTopicRemovalsJobDef,
  type StreamAr,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import {
  JobFromDef,
  type JobReport,
  type JobRun,
  type UnitOfWork,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

/**
 * Напоминание об удалении тем: выборка `findTopicsToAnnounce` отдаёт потоки,
 * которым пора напомнить, `announceTopicRemoval` ставит отметку и публикует
 * `topicRemovalAnnounced`. Своя UoW на поток: сбой записи одного не обрывает
 * обход, без отметки следующий прогон повторит. Порт тем не трогает.
 */
export class AnnounceTopicRemovalsJob extends JobFromDef<
  typeof AnnounceTopicRemovalsJobDef,
  StreamDeps
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(AnnounceTopicRemovalsJobDef, deps, module);
  }

  protected async run(job: JobRun): Promise<JobReport> {
    const due = await this.resolve.streams.findTopicsToAnnounce(this.now());
    return job.forEach(due, (stream, uow) => this.announce(stream, uow));
  }

  private async announce(stream: StreamAr, uow: UnitOfWork) {
    const announced = stream.announceTopicRemoval(this.now());
    if (!announced.ok) return announced;
    uow.register(stream, this.resolve.streams);
    return ok();
  }
}
