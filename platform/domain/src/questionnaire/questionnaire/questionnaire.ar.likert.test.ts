import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import { QuestionnaireAr } from './questionnaire.ar';
import { QuestionnaireEvents } from './questionnaire.events';
import {
  LIKERT_OWNER_INFO,
  likertInput,
  likertPool,
  QUESTIONNAIRE,
  RESPONDENT,
  T0,
} from './questionnaire.fixture';

// Перенос `likert/likert-questionnaire-ar.test.ts`: likert — ветка `kind` в
// `QuestionnaireAr`; `likertScores` и `ownerInfo` идут в событие completed.

const mapping = (
  subcategory: string,
  weight: number,
  category = 'team_skills',
) => ({
  category,
  subcategory,
  weight,
});
const q = (code: string, m: ReturnType<typeof mapping>) => ({
  questionCode: code,
  question: `Вопрос ${code}`,
  likertMapping: m,
});

function run(
  pool = likertPool(),
  answers: string[],
  info: Record<string, unknown> = LIKERT_OWNER_INFO,
) {
  const ar = expectOk(
    QuestionnaireAr.createLikert(likertInput(pool, info), T0),
  );
  ar.pullEvents();
  expectOk(ar.start(T0 + 1));
  let last: ReturnType<QuestionnaireAr['handleAction']> | undefined;
  answers.forEach((value, i) => {
    last = ar.handleAction(T0 + 10 + i, { type: 'callback', value });
  });
  return { ar, last };
}

describe('QuestionnaireAr (likert) — завершение', () => {
  it('вычисляет likertScores и кладёт ownerInfo и kind в completed; answers в событии нет', () => {
    const { ar, last } = run(likertPool(), ['4', '2']);
    expect(last && expectOk(last).type).toBe('completed');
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
    expect(events[0]?.payload).not.toHaveProperty('answers');
  });

  it('разный вес даёт средневзвешенное: (5·0.75 + 1·1.25) / 2 = 2.5', () => {
    const pool = likertPool([
      q('a', mapping('communication', 0.75)),
      q('b', mapping('communication', 1.25)),
    ]);
    const { ar } = run(pool, ['5', '1']);
    expect(ar.pullEvents()[0]?.payload).toMatchObject({
      likertScores: [
        { category: 'team_skills', subcategory: 'communication', score: 2.5 },
      ],
    });
  });
});

describe('QuestionnaireAr (likert) — вопросы по шкале Лайкерта', () => {
  it('LikertQuestion → choice без multiple, пять вариантов 1..5', () => {
    const ar = expectOk(QuestionnaireAr.createLikert(likertInput(), T0));
    expectOk(ar.start(T0 + 1));
    const screen = ar.screen();
    expect(screen.type).toBe('new_question');
    if (screen.type === 'new_question' && screen.question.type === 'choice') {
      expect(screen.question.multiple).toBe(false);
      expect(screen.question.answers).toHaveLength(5);
      expect(screen.question.answers[0]?.answerCode).toBe('1');
      expect(screen.question.answers[4]?.answerCode).toBe('5');
    } else {
      throw new Error('ожидался choice-вопрос');
    }
  });
});

describe('QuestionnaireAr (likert) — answer', () => {
  const started = (pool = likertPool()) => {
    const ar = expectOk(
      QuestionnaireAr.createLikert(likertInput(pool, LIKERT_OWNER_INFO), T0),
    );
    ar.pullEvents();
    expectOk(ar.start(T0 + 1));
    return ar;
  };
  const answerAll = (ar: QuestionnaireAr, scores: string[]) => {
    const codes = ar
      .snapshot()
      .questionPool.questions.map((x) => x.questionCode);
    scores.forEach((answer, i) => {
      const questionCode = codes[i];
      if (questionCode === undefined) throw new Error('лишний ответ в тесте');
      expectOk(ar.answer(T0 + 10 + i, { questionCode, answer }));
    });
  };

  it('ответ шкалой записан кодом балла и ведёт к следующему вопросу', () => {
    const ar = started();
    answerAll(ar, ['4']);
    expect(ar.snapshot()).toMatchObject({
      currentQuestionCode: 'm2',
      answers: [{ questionCode: 'm1', answerCode: '4', answeredAt: T0 + 10 }],
    });
  });

  it('последний ответ: completed с likertScores, ownerInfo и kind, без answers', () => {
    const ar = started();
    answerAll(ar, ['4', '2']);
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
    expect(events[0]?.payload).not.toHaveProperty('answers');
    expect(ar.snapshot().status).toBe('completed');
  });

  it('разный вес даёт средневзвешенное: (5·0.75 + 1·1.25) / 2 = 2.5', () => {
    const ar = started(
      likertPool([
        q('a', mapping('communication', 0.75)),
        q('b', mapping('communication', 1.25)),
      ]),
    );
    answerAll(ar, ['5', '1']);
    expect(ar.pullEvents()[0]?.payload).toMatchObject({
      likertScores: [
        { category: 'team_skills', subcategory: 'communication', score: 2.5 },
      ],
    });
  });

  it.each(['0', '6', '3.5', 'да', ''])(
    'ответ %p вне шкалы 1–5 — QUESTIONNAIRE_INVALID_ANSWER',
    (answer) => {
      const ar = started();
      const before = ar.snapshot();
      expectErr(
        ar.answer(T0 + 10, { questionCode: 'm1', answer }),
        'QUESTIONNAIRE_INVALID_ANSWER',
      );
      expect(ar.snapshot()).toEqual(before);
    },
  );

  it('массив вместо балла — QUESTIONNAIRE_INVALID_ANSWER', () => {
    const ar = started();
    expectErr(
      ar.answer(T0 + 10, { questionCode: 'm1', answer: ['4'] }),
      'QUESTIONNAIRE_INVALID_ANSWER',
    );
  });

  it('ответ на второй вопрос раньше первого — QUESTIONNAIRE_QUESTION_NOT_CURRENT', () => {
    const ar = started();
    expectErr(
      ar.answer(T0 + 10, { questionCode: 'm2', answer: '3' }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
  });

  it('на приглашённой анкете (не начата) — QUESTIONNAIRE_NOT_IN_PROGRESS', () => {
    const ar = expectOk(QuestionnaireAr.createLikert(likertInput(), T0));
    ar.pullEvents();
    const before = ar.snapshot();
    const error = expectErr(
      ar.answer(T0 + 10, { questionCode: 'm1', answer: '4' }),
      'QUESTIONNAIRE_NOT_IN_PROGRESS',
    );
    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('отказ от приглашения закрывает анкету: answer после decline — NOT_IN_PROGRESS', () => {
    const ar = expectOk(QuestionnaireAr.createLikert(likertInput(), T0));
    expectOk(ar.decline(T0 + 1));
    expectErr(
      ar.answer(T0 + 10, { questionCode: 'm1', answer: '4' }),
      'QUESTIONNAIRE_NOT_IN_PROGRESS',
    );
  });
});
