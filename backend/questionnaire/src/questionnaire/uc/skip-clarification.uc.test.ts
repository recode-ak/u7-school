import { beforeEach, describe, expect, it } from 'bun:test';
import type { QuestionnairePool } from '@u7-scl/domain/questionnaire';
import { QuestionnaireModuleDef } from '@u7-scl/domain/questionnaire/contract';
import { type Caller, GuestCaller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { QuestionnaireUser } from '../../questionnaire.module';
import {
  admin,
  MISSING,
  makeEnv,
  OWNER_INFO,
  outsider,
  QUESTIONNAIRE,
  REQ,
  RESPONDENT,
  respondent,
  state,
  T0,
} from './questionnaire-uc.fixture';
import { SkipClarificationUc } from './skip-clarification.uc';

// UC `skipClarification`: «Пропустить» шаг уточнения. Policy — `isRespondent`.
// Правила шага — в агрегате (`questionnaire.ar.clarification.test.ts`); здесь —
// проводка: запись, событие завершения, вход, доступ (TST-03).

let env: ReturnType<typeof makeEnv>;
const run = (input: unknown, caller: Caller<QuestionnaireUser> = respondent) =>
  new SkipClarificationUc(env.deps, QuestionnaireModuleDef).handle(
    input,
    caller,
    REQ,
  );
const to = (questionCode: string) => ({
  questionnaireId: QUESTIONNAIRE,
  questionCode,
});
const untouched = () => {
  expect(env.questionnaires.saved).toEqual([]);
  expect(env.ctx.published).toEqual([]);
};

/** Единственный вопрос q1 с вариантом «Другое» (`withText`). */
const otherPool = (): QuestionnairePool => ({
  questions: [
    {
      question: 'Q1',
      questionCode: 'q1',
      type: 'choice',
      multiple: false,
      answers: [
        { answer: 'Да', answerCode: 'yes' },
        { answer: 'Другое', answerCode: 'other', withText: true },
      ],
    },
  ],
});
const chosenOther = {
  questionPool: otherPool(),
  answers: [{ questionCode: 'q1', answerCode: 'other', answeredAt: T0 - 1000 }],
  awaitingClarification: true as const,
};

beforeEach(() => {
  env = makeEnv();
  env.seed(state('in_progress', chosenOther));
});

describe('SkipClarificationUc', () => {
  it('на последнем вопросе: флаг снят, текст не пишется, анкета completed, событие completed', async () => {
    expect(expectOk(await run(to('q1')))).toEqual({});
    const stored = env.stored();
    expect(stored).toMatchObject({
      status: 'completed',
      completedAt: T0,
      currentQuestionCode: null,
      answers: chosenOther.answers,
    });
    expect(stored).not.toHaveProperty('awaitingClarification');
    expect(env.questionnaires.saved).toHaveLength(1);
    expect(env.events()).toEqual([
      [
        'questionnaire.questionnaire.completed',
        {
          questionnaireId: QUESTIONNAIRE,
          respondentId: RESPONDENT,
          kind: 'standard',
          ownerInfo: OWNER_INFO,
        },
      ],
    ]);
  });

  it('уточнение не ожидается — QUESTIONNAIRE_CLARIFICATION_NOT_PENDING, ничего не записано', async () => {
    env.seed(state('in_progress'));
    const error = expectErr(
      await run(to('q1')),
      'QUESTIONNAIRE_CLARIFICATION_NOT_PENDING',
    );
    expect(error.kind).toBe('conflict');
    untouched();
  });

  it('анкеты нет — QUESTIONNAIRE_NOT_FOUND с payload', async () => {
    const error = expectErr(
      await run({ ...to('q1'), questionnaireId: MISSING }),
      'QUESTIONNAIRE_NOT_FOUND',
    );
    expect(error.payload).toEqual({ questionnaireId: MISSING });
    untouched();
  });
});

describe('SkipClarificationUc — вход (INPUT_VALIDATION)', () => {
  it.each([
    ['пустой код вопроса', to('')],
    ['код вопроса не задан', { questionnaireId: QUESTIONNAIRE }],
    ['анкета — не uuid', { ...to('q1'), questionnaireId: 'не-uuid' }],
  ])('%s — INPUT_VALIDATION, ничего не записано', async (_, input) => {
    expectErr(await run(input), 'INPUT_VALIDATION');
    untouched();
  });
});

describe('SkipClarificationUc — доступ (isRespondent)', () => {
  it.each([
    ['чужой человек', outsider],
    ['администратор', admin],
  ])('%s — ACCESS_DENIED, ничего не записано', async (_, who) => {
    expectErr(await run(to('q1'), who), 'ACCESS_DENIED');
    untouched();
  });

  it('гость — UNAUTHORIZED, ничего не записано', async () => {
    expectErr(await run(to('q1'), new GuestCaller()), 'UNAUTHORIZED');
    untouched();
  });
});
