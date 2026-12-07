import {
  AnswerUcDef,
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

type Input = ParsedInputOf<typeof AnswerUcDef>;

/** `answer`: ответ на текущий вопрос по его коду; исход решает агрегат. */
export class AnswerUc extends UseCaseFromDef<
  typeof AnswerUcDef,
  QuestionnaireDeps,
  Loaded,
  QuestionnaireUser
> {
  constructor(deps: QuestionnaireDeps, module: typeof QuestionnaireModuleDef) {
    super(AnswerUcDef, deps, module);
  }

  protected async load({ questionnaireId }: Input) {
    const questionnaire =
      await this.resolve.questionnaires.findById(questionnaireId);
    return questionnaire
      ? ok({ questionnaire })
      : QuestionnaireErrors.NOT_FOUND.err({ questionnaireId });
  }

  protected async execute(
    { questionCode, answer }: Input,
    { questionnaire }: Loaded,
    uow: UnitOfWork,
  ) {
    const answered = questionnaire.answer(this.now(), { questionCode, answer });
    if (!answered.ok) return answered;
    uow.register(questionnaire, this.resolve.questionnaires);
    return ok({});
  }
}
