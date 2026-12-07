import {
  GoBackUcDef,
  type QuestionnaireAr,
  QuestionnaireErrors,
  type QuestionnaireModuleDef,
} from '@u7-scl/domain/questionnaire';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type {
  QuestionnaireDeps,
  QuestionnaireUser,
} from '../../questionnaire.module';

/** Загруженное — контекст Policy `isRespondent`. */
type Loaded = { readonly questionnaire: QuestionnaireAr };

type Input = ParsedInputOf<typeof GoBackUcDef>;

/** `goBack`: возврат к предыдущему вопросу маршрута; решает агрегат. */
export class GoBackUc extends UseCaseFromDef<
  typeof GoBackUcDef,
  QuestionnaireDeps,
  Loaded,
  QuestionnaireUser
> {
  constructor(deps: QuestionnaireDeps, module: typeof QuestionnaireModuleDef) {
    super(GoBackUcDef, deps, module);
  }

  protected async load({ questionnaireId }: Input) {
    const questionnaire =
      await this.resolve.questionnaires.findById(questionnaireId);
    return questionnaire
      ? ok({ questionnaire })
      : QuestionnaireErrors.NOT_FOUND.err({ questionnaireId });
  }

  protected async execute(
    { questionCode }: Input,
    { questionnaire }: Loaded,
    uow: UnitOfWork,
  ) {
    const done = questionnaire.goBack(this.now(), { questionCode });
    if (!done.ok) return done;
    uow.register(questionnaire, this.resolve.questionnaires);
    return ok({});
  }
}
