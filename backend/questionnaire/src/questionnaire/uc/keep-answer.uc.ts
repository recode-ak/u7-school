import {
  KeepAnswerUcDef,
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

type Input = ParsedInputOf<typeof KeepAnswerUcDef>;

/** `keepAnswer`: оставить прежний ответ без правок; исход решает агрегат. */
export class KeepAnswerUc extends UseCaseFromDef<
  typeof KeepAnswerUcDef,
  QuestionnaireDeps,
  Loaded,
  QuestionnaireUser
> {
  constructor(deps: QuestionnaireDeps, module: typeof QuestionnaireModuleDef) {
    super(KeepAnswerUcDef, deps, module);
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
    const done = questionnaire.keepAnswer(this.now(), { questionCode });
    if (!done.ok) return done;
    uow.register(questionnaire, this.resolve.questionnaires);
    return ok({});
  }
}
