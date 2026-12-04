import {
  CheckStudentGroupJobDef,
  GroupSetupAr,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import { JobFromDef, type JobReport, type JobRun } from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';
import { GroupSetupId } from '../group-setup-id';

/**
 * Проверка группы студентов: порт бота называет проблемы настройки, запись
 * школы отмечает итог (с проблемами — событие для организаторов) и прогон
 * пишет предупреждение в лог. Порт не ответил (сборка без бота, мессенджер
 * недоступен) — прогон пуст: запись не трогается, сообщения нет.
 */
export class CheckStudentGroupJob extends JobFromDef<
  typeof CheckStudentGroupJobDef,
  StreamDeps
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(CheckStudentGroupJobDef, deps, module);
  }

  protected async run(job: JobRun): Promise<JobReport> {
    const answer = await this.resolve.groupSetup.problems();
    if (!answer.ok) return job.forEach([], async () => ok());
    const problems = answer.value;
    if (problems.length > 0) {
      this.resolve.app.logger.warn(
        this.def.name,
        'Группу студентов нужно настроить — организаторам ушло напоминание',
        { problems: [...problems] },
      );
    }
    const at = this.now();
    const uuid = GroupSetupId.of(this.resolve.schoolId);
    const stored = await this.resolve.groupSetups.findById(uuid);
    return job.forEach([stored], async (found, uow) => {
      const setup =
        found === undefined ? GroupSetupAr.create({ uuid }, at) : ok(found);
      if (!setup.ok) return setup;
      const checked = setup.value.check(problems, at);
      if (!checked.ok) return checked;
      uow.register(setup.value, this.resolve.groupSetups);
      return ok();
    });
  }
}
