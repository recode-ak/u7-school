import { beforeEach, describe, expect, it } from 'bun:test';
import { QuestionnaireModuleDef } from '@u7-scl/domain/questionnaire/contract';
import { type Caller, GuestCaller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { QuestionnaireUser } from '../../questionnaire.module';
import { KeepAnswerUc } from './keep-answer.uc';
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

// UC `keepAnswer`: «оставить» прежний ответ текущего вопроса. Policy —
// `isRespondent`. Правила — в агрегате (`questionnaire.ar.keep.test.ts`); здесь —
// проводка: запись, событие завершения, вход, доступ (TST-03).

let env: ReturnType<typeof makeEnv>;
const run = (input: unknown, caller: Caller<QuestionnaireUser> = respondent) =>
  new KeepAnswerUc(env.deps, QuestionnaireModuleDef).handle(input, caller, REQ);
const to = (questionCode: string) => ({
  questionnaireId: QUESTIONNAIRE,
  questionCode,
});
const untouched = () => {
  expect(env.questionnaires.saved).toEqual([]);
  expect(env.ctx.published).toEqual([]);
};

const OLD = T0 - 1000;
/** После «Пред.»: текущий — последний q2, у обоих вопросов есть ответ. */
const answered = {
  currentQuestionCode: 'q2',
  answers: [
    { questionCode: 'q1', answerCode: 'yes', answeredAt: OLD },
    { questionCode: 'q2', answerCode: 'ok', answeredAt: OLD },
  ],
};

beforeEach(() => {
  env = makeEnv();
  env.seed(state('in_progress', answered));
});

describe('KeepAnswerUc', () => {
  it('в конце маршрута: запись цела, анкета completed, событие completed', async () => {
    expect(expectOk(await run(to('q2')))).toEqual({});
    expect(env.stored()).toMatchObject({
      status: 'completed',
      completedAt: T0,
      currentQuestionCode: null,
      answers: answered.answers,
    });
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

  it('у текущего нет ответа — QUESTIONNAIRE_NO_ANSWER_TO_KEEP, ничего не записано', async () => {
    env.seed(state('in_progress'));
    const error = expectErr(
      await run(to('q1')),
      'QUESTIONNAIRE_NO_ANSWER_TO_KEEP',
    );
    expect(error.kind).toBe('conflict');
    untouched();
  });

  it('анкеты нет — QUESTIONNAIRE_NOT_FOUND с payload', async () => {
    const error = expectErr(
      await run({ ...to('q2'), questionnaireId: MISSING }),
      'QUESTIONNAIRE_NOT_FOUND',
    );
    expect(error.payload).toEqual({ questionnaireId: MISSING });
    untouched();
  });
});

describe('KeepAnswerUc — вход (INPUT_VALIDATION)', () => {
  it.each([
    ['пустой код вопроса', to('')],
    ['код вопроса не задан', { questionnaireId: QUESTIONNAIRE }],
    ['анкета — не uuid', { ...to('q2'), questionnaireId: 'не-uuid' }],
  ])('%s — INPUT_VALIDATION, ничего не записано', async (_, input) => {
    expectErr(await run(input), 'INPUT_VALIDATION');
    untouched();
  });
});

describe('KeepAnswerUc — доступ (isRespondent)', () => {
  it.each([
    ['чужой человек', outsider],
    ['администратор', admin],
  ])('%s — ACCESS_DENIED, ничего не записано', async (_, who) => {
    expectErr(await run(to('q2'), who), 'ACCESS_DENIED');
    untouched();
  });

  it('гость — UNAUTHORIZED, ничего не записано', async () => {
    expectErr(await run(to('q2'), new GuestCaller()), 'UNAUTHORIZED');
    untouched();
  });
});
