import {
  OpenQuestionnaireTaskErDef,
  QUESTIONNAIRE_TASK_KINDS,
  type QuestionnaireModuleDef,
} from '@o-scl/domain/questionnaire/contract';
import { OpenTasksUcDef } from '@o-scl/domain/task/contract';
import { ok, type SystemCaller } from 'dmg-core';
import {
  type ReactionEnvelopeOf,
  ReactionFromDef,
  type Trace,
  type UnitOfWork,
} from 'dmg-core/app';
import type { QuestionnaireDeps } from '../../questionnaire.module';

type Def = typeof OpenQuestionnaireTaskErDef;

/**
 * Обычная анкета запущена — дело «Завершить анкету» её респонденту:
 * `openTasks` с ключом-анкетой и `refs` для карточки. Курс — `courseId`
 * владельца из `ownerInfo`, если это непустая строка (тот же ключ, что в
 * выборке анкет по курсу). Likert-анкета делом не становится. Отказ модуля
 * задач — ответ реакции (лог); пропущенное дело чинит сверка.
 */
export class OpenQuestionnaireTaskEr extends ReactionFromDef<
  Def,
  QuestionnaireDeps
> {
  constructor(deps: QuestionnaireDeps, module: typeof QuestionnaireModuleDef) {
    super(OpenQuestionnaireTaskErDef, deps, module);
  }

  protected async react(
    event: ReactionEnvelopeOf<Def>,
    _: UnitOfWork,
    caller: SystemCaller,
    trace: Trace,
  ) {
    const { questionnaireId, respondentId, kind, ownerInfo } = event.payload;
    if (kind !== 'standard') return ok();
    const courseId = ownerInfo.courseId;
    const res = await this.call(
      OpenTasksUcDef,
      {
        kind: QUESTIONNAIRE_TASK_KINDS.complete,
        key: questionnaireId,
        refs:
          typeof courseId === 'string' && courseId !== ''
            ? { questionnaireId, courseId }
            : { questionnaireId },
        executorIds: [respondentId],
      },
      caller,
      trace,
    );
    return res.ok ? ok() : res;
  }
}
