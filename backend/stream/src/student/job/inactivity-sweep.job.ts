import {
  InactivitySweepJobDef,
  type StreamAr,
  type StreamModuleDef,
  type StudentAr,
  StudentProgressDqs,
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
 * Обход учащихся: кому и когда слать уведомление, решает `StudentAr`; Job
 * отбирает записи и фиксирует маркеры. «Ждёт итога» — по снимку потока
 * записи (`StudentProgressDqs`); потоки читаются одним запросом на обход,
 * поток не найден — студент итога не ждёт. События уходят из UoW записи.
 */
export class InactivitySweepJob extends JobFromDef<
  typeof InactivitySweepJobDef,
  StreamDeps
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(InactivitySweepJobDef, deps, module);
  }

  protected async run(job: JobRun): Promise<JobReport> {
    const studying = await this.resolve.students.findStudying();
    const streamIds = [...new Set(studying.map((s) => s.view().streamId))];
    const streams = new Map(
      (await this.resolve.streams.findByIds(streamIds)).map((stream) => [
        stream.uuid,
        stream,
      ]),
    );
    return job.forEach(studying, (student, uow) =>
      this.notice(student, streams.get(student.view().streamId), uow),
    );
  }

  private async notice(
    student: StudentAr,
    stream: StreamAr | undefined,
    uow: UnitOfWork,
  ) {
    const at = this.now();
    const facts = {
      awaitsOutcome:
        stream !== undefined &&
        new StudentProgressDqs(
          stream.view().contentSnapshot,
          student,
        ).awaitsOutcome(),
    };
    if (!student.needsInactivityNotice(at, facts)) return ok();
    const noticed = student.noticeInactivity(at, facts);
    if (!noticed.ok) return noticed;
    uow.register(student, this.resolve.students);
    return ok();
  }
}
