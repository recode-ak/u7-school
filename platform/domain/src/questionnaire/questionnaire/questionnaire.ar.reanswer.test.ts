import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { QuestionnairePool } from './question';
import { QuestionnaireAr } from './questionnaire.ar';
import { QuestionnaireEvents } from './questionnaire.events';
import {
  jumpPool,
  LIKERT_OWNER_INFO,
  likertInput,
  mixedPool,
  QUESTIONNAIRE,
  RESPONDENT,
  stored,
  T0,
  tailBranchPool,
} from './questionnaire.fixture';
import type { AnswerVo } from './questionnaire.state';

// Переответ на текущий вопрос, у которого запись уже есть («Пред.»): запись
// заменяется на месте, ответы вне нового маршрута снимаются, следующий —
// по одному вопросу маршрута, анкета завершается только в его конце.

const at = (n: number) => T0 + n * 1000;
const ans = (
  questionCode: string,
  answerCode: string,
  answeredAt = T0,
): AnswerVo => ({
  questionCode,
  answerCode,
  answeredAt,
});

const restoreWith = (
  pool: QuestionnairePool,
  current: string,
  answers: AnswerVo[],
) =>
  QuestionnaireAr.restore(
    stored('in_progress', {
      questionPool: pool,
      currentQuestionCode: current,
      answers,
    }),
  );

describe('answer — замена записи при переответе', () => {
  it('одна запись на questionCode: позиция прежняя, answeredAt = at, ответы после неё целы', () => {
    const ar = restoreWith(mixedPool(), 'q1', [
      ans('q1', 'yes'),
      ans('q2', 'fe'),
    ]);
    expectOk(ar.answer(at(5), { questionCode: 'q1', answer: 'no' }));
    expect(ar.snapshot().answers).toEqual([
      ans('q1', 'no', at(5)),
      ans('q2', 'fe'),
    ]);
  });

  it('текстовый вопрос: новый текст заменяет прежний на месте', () => {
    const ar = restoreWith(mixedPool(), 'q3', [
      ans('q1', 'yes'),
      ans('q2', 'fe'),
      {
        questionCode: 'q3',
        answerCode: 'text',
        answerText: 'Было',
        answeredAt: T0,
      },
    ]);
    expectOk(ar.answer(at(5), { questionCode: 'q3', answer: 'Стало' }));
    expect(ar.snapshot().answers.slice(2)).toEqual([
      {
        questionCode: 'q3',
        answerCode: 'text',
        answerText: 'Стало',
        answeredAt: at(5),
      },
    ]);
  });

  it('следующий — следующий вопрос маршрута, даже если на него уже есть ответ; анкета не завершается', () => {
    const ar = restoreWith(mixedPool(), 'q1', [
      ans('q1', 'yes'),
      ans('q2', 'fe'),
      {
        questionCode: 'q3',
        answerCode: 'text',
        answerText: 'Ответ',
        answeredAt: T0,
      },
    ]);
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'no' }));
    expect(ar.snapshot()).toMatchObject({
      status: 'in_progress',
      currentQuestionCode: 'q2',
    });
    expect(ar.pullEvents()).toEqual([]);
  });

  it('ответ на не текущий, но отвеченный вопрос впереди — QUESTION_NOT_CURRENT, запись не меняется', () => {
    const ar = restoreWith(mixedPool(), 'q1', [
      ans('q1', 'yes'),
      ans('q2', 'fe'),
    ]);
    const before = ar.snapshot();
    expectErr(
      ar.answer(at(1), { questionCode: 'q2', answer: ['be'] }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    expect(ar.snapshot()).toEqual(before);
  });
});

describe('answer — снятие ответов вне маршрута', () => {
  const jumpAnswers = [
    ans('how_found', 'telegram'),
    ans('interest_reason', 'professionals'),
    ans('experience', 'beginner'),
    ans('language', 'js_ts'),
    ans('format', 'offline'),
    ans('goals', 'fullstack'),
  ];

  it('intensity base → intensive: base_days и base_time сняты, следующий intensive_time, total 9', () => {
    const ar = restoreWith(jumpPool(), 'intensity', [
      ...jumpAnswers,
      ans('intensity', 'base'),
      ans('base_days', 'mon'),
      ans('base_time', '9_11'),
    ]);
    expectOk(
      ar.answer(at(1), { questionCode: 'intensity', answer: 'intensive' }),
    );
    const state = ar.snapshot();
    expect(state.answers.map((a) => a.questionCode)).toEqual([
      ...jumpAnswers.map((a) => a.questionCode),
      'intensity',
    ]);
    expect(state.currentQuestionCode).toBe('intensive_time');
    expect(ar.respondentView().question).toMatchObject({
      code: 'intensive_time',
      index: 8,
      total: 9,
    });
  });

  it('тот же ответ в ветке: ответы ветки остаются, следующий base_days', () => {
    const ar = restoreWith(jumpPool(), 'intensity', [
      ...jumpAnswers,
      ans('intensity', 'base'),
      ans('base_days', 'mon'),
    ]);
    expectOk(ar.answer(at(1), { questionCode: 'intensity', answer: 'base' }));
    expect(ar.snapshot().answers.map((a) => a.questionCode)).toContain(
      'base_days',
    );
    expect(ar.snapshot().currentQuestionCode).toBe('base_days');
  });
});

describe('завершение — только в конце маршрута', () => {
  it('q1 = a, q2 отвечен, текущий q3; назад до q1, q1 = b → следующий q2 с ответом → keepAnswer → completed', () => {
    const ar = restoreWith(tailBranchPool(), 'q3', [
      ans('q1', 'a'),
      ans('q2', 'ok'),
    ]);
    expectOk(ar.goBack(at(1), { questionCode: 'q3' }));
    expectOk(ar.goBack(at(2), { questionCode: 'q2' }));
    expectOk(ar.answer(at(3), { questionCode: 'q1', answer: 'b' }));
    expect(ar.snapshot()).toMatchObject({
      status: 'in_progress',
      currentQuestionCode: 'q2',
    });
    expect(ar.pullEvents()).toEqual([]);

    expectOk(ar.keepAnswer(at(4), { questionCode: 'q2' }));
    expect(ar.snapshot()).toMatchObject({
      status: 'completed',
      currentQuestionCode: null,
      completedAt: at(4),
    });
    expect(ar.snapshot().answers).toEqual([
      ans('q1', 'b', at(3)),
      ans('q2', 'ok'),
    ]);
    expect(ar.pullEvents()).toEqual([
      QuestionnaireEvents.completed.make({
        questionnaireId: QUESTIONNAIRE,
        respondentId: RESPONDENT,
        kind: 'standard',
        ownerInfo: ar.snapshot().ownerInfo,
      }),
    ]);
  });
});

describe('Лайкерт — переответ после «Пред.»', () => {
  it('likertScores по новому ответу, без удвоения; payload прежний, ответов в нём нет', () => {
    const ar = expectOk(QuestionnaireAr.createLikert(likertInput(), T0));
    expectOk(ar.start(at(1)));
    ar.pullEvents();
    expectOk(ar.answer(at(2), { questionCode: 'm1', answer: '4' }));
    expectOk(ar.goBack(at(3), { questionCode: 'm2' }));
    expectOk(ar.answer(at(4), { questionCode: 'm1', answer: '2' }));
    expectOk(ar.answer(at(5), { questionCode: 'm2', answer: '5' }));
    const events = ar.pullEvents();
    expect(events).toEqual([
      QuestionnaireEvents.completed.make({
        questionnaireId: QUESTIONNAIRE,
        respondentId: RESPONDENT,
        kind: 'likert',
        ownerInfo: LIKERT_OWNER_INFO,
        likertScores: [
          {
            category: 'professional_skills',
            subcategory: 'work_quality',
            score: 2,
          },
          {
            category: 'professional_skills',
            subcategory: 'algorithmic_thinking',
            score: 5,
          },
        ],
      }),
    ]);
    expect(events[0]?.payload).not.toHaveProperty('answers');
    expect(ar.snapshot().answers).toHaveLength(2);
  });
});
