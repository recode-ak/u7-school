import {
  type QuestionnaireAr,
  QuestionnaireErrors,
  type QuestionnaireModuleDef,
  SkipClarificationUcDef,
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

type Input = ParsedInputOf<typeof SkipClarificationUcDef>;

/** `skipClarification`: отказ от уточнения; исход решает агрегат. */
export class SkipClarificationUc extends UseCaseFromDef<
  typeof SkipClarificationUcDef,
  QuestionnaireDeps,
  Loaded,
  QuestionnaireUser
> {
  constructor(deps: QuestionnaireDeps, module: typeof QuestionnaireModuleDef) {
    super(SkipClarificationUcDef, deps, module);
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
    const done = questionnaire.skipClarification(this.now(), { questionCode });
    if (!done.ok) return done;
    uow.register(questionnaire, this.resolve.questionnaires);
    return ok({});
  }
}
