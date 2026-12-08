import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import type { LikertQuestionPool } from './likert/likert-question';
import type { QuestionnairePool } from './question';
import { QuestionnaireAr } from './questionnaire.ar';
import { QuestionnaireEvents } from './questionnaire.events';
import {
  LIKERT_OWNER_INFO,
  likertInput,
  likertPool,
  mixedPool,
  QUESTIONNAIRE,
  RESPONDENT,
  standardInput,
  stored,
  T0,
} from './questionnaire.fixture';
import type { AnswerVo } from './questionnaire.state';

// Флаг `sensitive` вопроса пула переходит в запись ответа (закрытая ветка
// `AnswerVo`): при ответе, переответе, уточнении, у likert. Открытый ответ ключа
// `sensitive` не получает.

const at = (n: number) => T0 + n * 1000;

/** `mixedPool` (choice → multiple → text) с флагом на выбранных вопросах. */
const flagged = (...codes: string[]): QuestionnairePool => {
  const pool = mixedPool();
  return {
    ...pool,
    questions: pool.questions.map((q) =>
      codes.includes(q.questionCode) ? { ...q, sensitive: true } : q,
    ),
  };
};

const create = (pool: QuestionnairePool) =>
  expectOk(QuestionnaireAr.createStandard(standardInput(pool), T0));

describe('QuestionnaireAr — флаг sensitive: создание', () => {
  it('createStandard: флаг вопроса сохранён в questionPool записи', () => {
    const ar = create(flagged('q1'));
    const questions = (ar.snapshot().questionPool as QuestionnairePool)
      .questions;
    expect(questions.map((q) => q.sensitive)).toEqual([
      true,
      undefined,
      undefined,
    ]);
  });
});

describe('QuestionnaireAr — флаг sensitive: ответ', () => {
  it('одиночный choice: запись с sensitive: true', () => {
    const ar = create(flagged('q1'));
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    expect(ar.snapshot().answers).toEqual([
      {
        questionCode: 'q1',
        answerCode: 'yes',
        answeredAt: at(1),
        sensitive: true,
      },
    ]);
  });

  it('multiple: запись с sensitive: true, коды через запятую', () => {
    const ar = create(flagged('q2'));
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    expectOk(ar.answer(at(2), { questionCode: 'q2', answer: ['fe', 'be'] }));
    expect(ar.snapshot().answers[1]).toEqual({
      questionCode: 'q2',
      answerCode: 'fe,be',
      answeredAt: at(2),
      sensitive: true,
    });
  });

  it('text: запись с sensitive: true и answerText', () => {
    const ar = create(flagged('q3'));
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    expectOk(ar.answer(at(2), { questionCode: 'q2', answer: ['fe'] }));
    expectOk(ar.answer(at(3), { questionCode: 'q3', answer: 'личное' }));
    expect(ar.snapshot().answers[2]).toEqual({
      questionCode: 'q3',
      answerCode: 'text',
      answerText: 'личное',
      answeredAt: at(3),
      sensitive: true,
    });
  });

  it('непомеченный вопрос: запись без ключа sensitive', () => {
    const ar = create(flagged('q3'));
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    const entry = ar.snapshot().answers[0];
    expect(entry).toEqual({
      questionCode: 'q1',
      answerCode: 'yes',
      answeredAt: at(1),
    });
    expect(entry).not.toHaveProperty('sensitive');
  });

  it('помечен только один вопрос: соседние записи открыты', () => {
    const ar = create(flagged('q2'));
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    expectOk(ar.answer(at(2), { questionCode: 'q2', answer: ['fe'] }));
    const [first, second] = ar.snapshot().answers;
    expect(first).not.toHaveProperty('sensitive');
    expect(second).toHaveProperty('sensitive', true);
  });
});

describe('QuestionnaireAr — флаг sensitive: переответ', () => {
  it('одна запись на вопрос, флаг сохранён, время новое', () => {
    const old: AnswerVo = {
      questionCode: 'q1',
      answerCode: 'yes',
      answeredAt: T0,
      sensitive: true,
    };
    const ar = QuestionnaireAr.restore(
      stored('in_progress', {
        questionPool: flagged('q1'),
        currentQuestionCode: 'q1',
        answers: [old],
      }),
    );
    expectOk(ar.answer(at(5), { questionCode: 'q1', answer: 'no' }));
    expect(ar.snapshot().answers).toEqual([
      {
        questionCode: 'q1',
        answerCode: 'no',
        answeredAt: at(5),
        sensitive: true,
      },
    ]);
  });
});

describe('QuestionnaireAr — флаг sensitive: «Другое» и уточнение', () => {
  const other = { answerCode: 'other', answer: 'Другое', withText: true };
  const pool = (): QuestionnairePool => ({
    questions: [
      {
        question: 'Q1',
        questionCode: 'q1',
        type: 'choice',
        multiple: false,
        sensitive: true,
        answers: [{ answerCode: 'yes', answer: 'Да' }, other],
      },
      {
        question: 'Q2',
        questionCode: 'q2',
        type: 'choice',
        multiple: false,
        answers: [{ answerCode: 'ok', answer: 'OK' }],
      },
    ],
  });

  it('выбор «Другое», затем уточнение: sensitive: true до и после, answerText записан', () => {
    const ar = create(pool());
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'other' }));
    expect(ar.snapshot().answers).toEqual([
      {
        questionCode: 'q1',
        answerCode: 'other',
        answeredAt: at(1),
        sensitive: true,
      },
    ]);
    expectOk(ar.answer(at(2), { questionCode: 'q1', answer: 'своё слово' }));
    expect(ar.snapshot().answers).toEqual([
      {
        questionCode: 'q1',
        answerCode: 'other',
        answerText: 'своё слово',
        answeredAt: at(1),
        sensitive: true,
      },
    ]);
  });
});

describe('QuestionnaireAr (likert) — флаг sensitive', () => {
  const pool = (): LikertQuestionPool => {
    const base = likertPool();
    return {
      ...base,
      questions: base.questions.map((q) =>
        q.questionCode === 'm1' ? { ...q, sensitive: true } : q,
      ),
    };
  };
  const started = () => {
    const ar = expectOk(
      QuestionnaireAr.createLikert(likertInput(pool(), LIKERT_OWNER_INFO), T0),
    );
    expectOk(ar.start(T0 + 1));
    ar.pullEvents();
    return ar;
  };

  it('ответ на помеченный likert-вопрос: sensitive: true, на соседний — без ключа', () => {
    const ar = started();
    expectOk(ar.answer(at(1), { questionCode: 'm1', answer: '4' }));
    expectOk(ar.answer(at(2), { questionCode: 'm2', answer: '2' }));
    const [first, second] = ar.snapshot().answers;
    expect(first).toEqual({
      questionCode: 'm1',
      answerCode: '4',
      answeredAt: at(1),
      sensitive: true,
    });
    expect(second).not.toHaveProperty('sensitive');
  });

  it('completed: likertScores как прежде (не маскируются)', () => {
    const ar = started();
    expectOk(ar.answer(at(1), { questionCode: 'm1', answer: '4' }));
    expectOk(ar.answer(at(2), { questionCode: 'm2', answer: '2' }));
    expect(ar.pullEvents()).toEqual([
      QuestionnaireEvents.completed.make({
        questionnaireId: QUESTIONNAIRE,
        respondentId: RESPONDENT,
        kind: 'likert',
        ownerInfo: LIKERT_OWNER_INFO,
        likertScores: [
          {
            category: 'professional_skills',
            subcategory: 'work_quality',
            score: 4,
          },
          {
            category: 'professional_skills',
            subcategory: 'algorithmic_thinking',
            score: 2,
          },
        ],
      }),
    ]);
  });
});
