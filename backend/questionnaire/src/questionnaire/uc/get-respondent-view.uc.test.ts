import { beforeEach, describe, expect, it } from 'bun:test';
import {
  GetRespondentViewUcDef,
  QuestionnaireModuleDef,
} from '@u7-scl/domain/questionnaire/contract';
import { type Caller, GuestCaller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import type { QuestionnaireUser } from '../../questionnaire.module';
import { GetRespondentViewUc } from './get-respondent-view.uc';
import {
  admin,
  likertState,
  MISSING,
  makeEnv,
  outsider,
  QUESTIONNAIRE,
  REQ,
  respondent,
  state,
  T0,
} from './questionnaire-uc.fixture';

// UC `getRespondentView` (Ф2): то, что видит респондент — вид `RespondentView`, не
// состояние анкеты. Читает респондент или администратор (`canAccess`); ничего не пишет.

let env: ReturnType<typeof makeEnv>;
const run = (
  caller: Caller<QuestionnaireUser> = respondent,
  questionnaireId: string = QUESTIONNAIRE,
) =>
  new GetRespondentViewUc(env.deps, QuestionnaireModuleDef).handle(
    { questionnaireId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
});

describe('GetRespondentViewUc', () => {
  it('in_progress: верх, тексты пула и текущий вопрос с прогрессом', async () => {
    env.seed(state('in_progress'));
    expect(expectOk(await run())).toStrictEqual({
      questionnaireId: QUESTIONNAIRE,
      kind: 'standard',
      status: 'in_progress',
      inviteText: 'Приглашаем пройти опрос',
      whyText: 'Это улучшит твои метрики',
      question: {
        code: 'q1',
        kind: 'single',
        text: 'Q1',
        options: [
          { code: 'yes', label: 'Да' },
          { code: 'no', label: 'Нет' },
        ],
        index: 1,
        total: 2,
      },
    });
  });

  it('вид не раскрывает состояние: нет answers, ownerInfo, draftAnswers, currentQuestionCode', async () => {
    env.seed(
      state('in_progress', {
        answers: [{ questionCode: 'q0', answerCode: 'yes', answeredAt: T0 }],
        draftAnswers: { q2: 'fe' },
      }),
    );
    const view = expectOk(await run());
    for (const key of [
      'answers',
      'ownerInfo',
      'draftAnswers',
      'currentQuestionCode',
    ]) {
      expect(view).not.toHaveProperty(key);
    }
  });

  it('completed: completionText без вопроса', async () => {
    env.seed(
      state('completed', {
        completedAt: T0,
        questionPool: {
          ...state('completed').questionPool,
          completionText: 'Спасибо!',
        },
      }),
    );
    const view = expectOk(await run());
    expect(view).toMatchObject({
      status: 'completed',
      completionText: 'Спасибо!',
    });
    expect(view).not.toHaveProperty('question');
  });

  it('Лайкерт in_progress: шкала 1–5 в options', async () => {
    env.seed(likertState('in_progress'));
    const view = expectOk(await run());
    expect(view).toMatchObject({ kind: 'likert', status: 'in_progress' });
    expect(view.question?.kind).toBe('single');
    expect(view.question?.options.map((o) => o.code)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
    ]);
  });

  it('выход проходит схему выхода Def', async () => {
    env.seed(state('in_progress'));
    expect(
      v.safeParse(GetRespondentViewUcDef.output, expectOk(await run())).success,
    ).toBe(true);
  });

  it('чтение ничего не пишет и не публикует', async () => {
    env.seed(state('in_progress'));
    expectOk(await run());
    expect(env.questionnaires.saved).toEqual([]);
    expect(env.ctx.published).toEqual([]);
  });

  it('администратор читает чужую анкету', async () => {
    env.seed(state('in_progress'));
    expect(expectOk(await run(admin)).questionnaireId).toBe(QUESTIONNAIRE);
  });

  it('чужой человек — ACCESS_DENIED', async () => {
    env.seed(state('in_progress'));
    expectErr(await run(outsider), 'ACCESS_DENIED');
  });

  it('гость — UNAUTHORIZED', async () => {
    env.seed(state('in_progress'));
    expectErr(await run(new GuestCaller()), 'UNAUTHORIZED');
  });

  it('анкеты нет — QUESTIONNAIRE_NOT_FOUND с payload', async () => {
    const error = expectErr(
      await run(respondent, MISSING),
      'QUESTIONNAIRE_NOT_FOUND',
    );
    expect(error.payload).toEqual({ questionnaireId: MISSING });
  });
});
