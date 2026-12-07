import { beforeEach, describe, expect, it } from 'bun:test';
import type { QuestionnairePool } from '@u7-scl/domain/questionnaire';
import { QuestionnaireModuleDef } from '@u7-scl/domain/questionnaire/contract';
import { type Caller, GuestCaller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { QuestionnaireUser } from '../../questionnaire.module';
import { AnswerUc } from './answer.uc';
import {
  admin,
  likertState,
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

// UC `answer` (Ф2): ответ на текущий вопрос по коду вопроса. Policy — `isRespondent`:
// чужой человек и администратор не отвечают за респондента. Отказ ничего не пишет
// и не публикует (TST-03).

let env: ReturnType<typeof makeEnv>;
const run = (input: unknown, caller: Caller<QuestionnaireUser> = respondent) =>
  new AnswerUc(env.deps, QuestionnaireModuleDef).handle(input, caller, REQ);
const to = (questionCode: string, answer: unknown) => ({
  questionnaireId: QUESTIONNAIRE,
  questionCode,
  answer,
});
const untouched = () => {
  expect(env.questionnaires.saved).toEqual([]);
  expect(env.ctx.published).toEqual([]);
};

/** Пул: множественный q1 → текстовый q2. */
const multiplePool = (): QuestionnairePool => ({
  questions: [
    {
      question: 'Что интересно?',
      questionCode: 'q1',
      type: 'choice',
      multiple: true,
      answers: [
        { answer: 'Фронтенд', answerCode: 'fe' },
        { answer: 'Бэкенд', answerCode: 'be' },
      ],
    },
    { question: 'О себе', questionCode: 'q2', type: 'text' },
  ],
});

beforeEach(() => {
  env = makeEnv();
  env.seed(state('in_progress'));
});

describe('AnswerUc — принятые ответы', () => {
  it('ответ пишется: выход {}, следующий вопрос текущий, событий нет', async () => {
    expect(expectOk(await run(to('q1', 'yes')))).toEqual({});
    expect(env.stored()).toMatchObject({
      status: 'in_progress',
      currentQuestionCode: 'q2',
      updatedAt: T0,
      answers: [{ questionCode: 'q1', answerCode: 'yes', answeredAt: T0 }],
    });
    expect(env.questionnaires.saved).toHaveLength(1);
    expect(env.ctx.published).toEqual([]);
  });

  it('последний ответ: анкета completed, событие completed без answers', async () => {
    expectOk(await run(to('q1', 'yes')));
    expectOk(await run(to('q2', 'ok')));
    expect(env.stored()).toMatchObject({
      status: 'completed',
      completedAt: T0,
      currentQuestionCode: null,
    });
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

  it('множественный выбор массивом кодов и текст принимаются входом', async () => {
    env.seed(state('in_progress', { questionPool: multiplePool() }));
    expectOk(await run(to('q1', ['fe', 'be'])));
    expectOk(await run(to('q2', 'Я разработчик')));
    expect(env.stored().answers).toEqual([
      { questionCode: 'q1', answerCode: 'fe,be', answeredAt: T0 },
      {
        questionCode: 'q2',
        answerCode: 'text',
        answerText: 'Я разработчик',
        answeredAt: T0,
      },
    ]);
  });

  it('Лайкерт: ответ шкалой завершает анкету, баллы в событии completed', async () => {
    env.seed(likertState('in_progress'));
    expectOk(await run(to('m1', '4')));
    expectOk(await run(to('m2', '2')));
    expect(env.stored().status).toBe('completed');
    const [event] = env.events();
    expect(event?.[0]).toBe('questionnaire.questionnaire.completed');
    expect(event?.[1]).toMatchObject({
      kind: 'likert',
      likertScores: [
        { subcategory: 'work_quality', score: 4 },
        { subcategory: 'algorithmic_thinking', score: 2 },
      ],
    });
    expect(event?.[1]).not.toHaveProperty('answers');
  });

  it('draftAnswers записи остаётся как был: UC его не трогает', async () => {
    env.seed(state('in_progress', { draftAnswers: { q2: 'fe' } }));
    expectOk(await run(to('q1', 'yes')));
    expect(env.stored().draftAnswers).toEqual({ q2: 'fe' });
  });
});

describe('AnswerUc — отказы доменной логики', () => {
  it('анкеты нет — QUESTIONNAIRE_NOT_FOUND с payload, ничего не записано', async () => {
    const error = expectErr(
      await run({ ...to('q1', 'yes'), questionnaireId: MISSING }),
      'QUESTIONNAIRE_NOT_FOUND',
    );
    expect(error.payload).toEqual({ questionnaireId: MISSING });
    untouched();
  });

  it.each([
    ['completed', state('completed', { completedAt: T0 }), 'q1'],
    ['abandoned', state('abandoned', { abandonReason: 'timeout' }), 'q1'],
    ['invited', state('invited'), 'q1'],
    ['Лайкерт invited', likertState('invited'), 'm1'],
  ])(
    '%s — QUESTIONNAIRE_NOT_IN_PROGRESS, ничего не записано и не опубликовано',
    async (_, seeded, questionCode) => {
      env.seed(seeded);
      const error = expectErr(
        await run(to(questionCode, questionCode === 'm1' ? '4' : 'yes')),
        'QUESTIONNAIRE_NOT_IN_PROGRESS',
      );
      expect(error.kind).toBe('conflict');
      untouched();
    },
  );

  it('вопрос не текущий — QUESTIONNAIRE_QUESTION_NOT_CURRENT, ничего не записано', async () => {
    const error = expectErr(
      await run(to('q2', 'ok')),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    expect(error.kind).toBe('conflict');
    untouched();
  });

  it('повтор ответа после принятия — QUESTION_NOT_CURRENT, второй ответ не записан', async () => {
    expectOk(await run(to('q1', 'yes')));
    expectErr(await run(to('q1', 'yes')), 'QUESTIONNAIRE_QUESTION_NOT_CURRENT');
    expect(env.stored().answers).toHaveLength(1);
    expect(env.questionnaires.saved).toHaveLength(1);
    expect(env.ctx.published).toEqual([]);
  });

  it('закрытый вопрос с кодом ответа текущего — QUESTION_NOT_CURRENT, не записано', async () => {
    expectOk(await run(to('q1', 'yes')));
    expectErr(await run(to('q1', 'ok')), 'QUESTIONNAIRE_QUESTION_NOT_CURRENT');
    expect(env.stored().answers).toHaveLength(1);
  });

  it('код не из пула — QUESTION_NOT_CURRENT, а не сбой сервера', async () => {
    expectErr(
      await run(to('нет-такого', 'yes')),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    untouched();
  });

  it('ответ не подходит — QUESTIONNAIRE_INVALID_ANSWER без payload, ничего не записано', async () => {
    const error = expectErr(
      await run(to('q1', 'alien')),
      'QUESTIONNAIRE_INVALID_ANSWER',
    );
    expect(error.kind).toBe('validation');
    expect(error.payload).toBeUndefined();
    untouched();
  });

  it('массив на одиночном вопросе — QUESTIONNAIRE_INVALID_ANSWER', async () => {
    expectErr(await run(to('q1', ['yes'])), 'QUESTIONNAIRE_INVALID_ANSWER');
    untouched();
  });
});

describe('AnswerUc — вход (INPUT_VALIDATION)', () => {
  it.each([
    ['пустой код вопроса', to('', 'yes')],
    ['код вопроса не задан', { questionnaireId: QUESTIONNAIRE, answer: 'yes' }],
    ['ответ не задан', { questionnaireId: QUESTIONNAIRE, questionCode: 'q1' }],
    ['ответ — число', to('q1', 1)],
    ['ответ — массив чисел', to('q1', [1])],
    ['анкета — не uuid', { ...to('q1', 'yes'), questionnaireId: 'не-uuid' }],
  ])('%s — INPUT_VALIDATION, ничего не записано', async (_, input) => {
    expectErr(await run(input), 'INPUT_VALIDATION');
    untouched();
  });
});

describe('AnswerUc — доступ (isRespondent)', () => {
  it.each([
    ['чужой человек', outsider],
    ['администратор', admin],
  ])(
    '%s — ACCESS_DENIED, ответ не записан и не опубликован',
    async (_, who) => {
      expectErr(await run(to('q1', 'yes'), who), 'ACCESS_DENIED');
      untouched();
      expect(env.stored().answers).toEqual([]);
    },
  );

  it('гость — UNAUTHORIZED, ничего не записано', async () => {
    expectErr(await run(to('q1', 'yes'), new GuestCaller()), 'UNAUTHORIZED');
    untouched();
  });
});
