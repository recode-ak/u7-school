import {
  INVITE_AFTER_IDLE_MS,
  type QuestionnaireAr,
  type QuestionnaireModuleDef,
  RemindIdleQuestionnairesJobDef,
} from '@o-scl/domain/questionnaire';
import { ok } from 'dmg-core';
import {
  JobFromDef,
  type JobReport,
  type JobRun,
  type UnitOfWork,
} from 'dmg-core/app';
import type { QuestionnaireDeps } from '../../questionnaire.module';

/**
 * Напоминания о незавершённых анкетах: ступень (сутки, неделя простоя)
 * выбирает `QuestionnaireAr.sweepIdle`; Job отбирает записи и фиксирует их.
 * События уходят из UoW записи, адресата в них нет (D-63).
 */
export class RemindIdleQuestionnairesJob extends JobFromDef<
  typeof RemindIdleQuestionnairesJobDef,
  QuestionnaireDeps
> {
  constructor(deps: QuestionnaireDeps, module: typeof QuestionnaireModuleDef) {
    super(RemindIdleQuestionnairesJobDef, deps, module);
  }

  protected async run(job: JobRun): Promise<JobReport> {
    const idle = await this.resolve.questionnaires.findIdle({
      idleMs: INVITE_AFTER_IDLE_MS,
      at: this.now(),
      kinds: ['standard'],
    });
    return job.forEach(idle, (questionnaire, uow) =>
      this.sweep(questionnaire, uow),
    );
  }

  private async sweep(questionnaire: QuestionnaireAr, uow: UnitOfWork) {
    const at = this.now();
    if (!questionnaire.needsSweep(at)) return ok();
    questionnaire.sweepIdle(at);
    uow.register(questionnaire, this.resolve.questionnaires);
    return ok();
  }
}
