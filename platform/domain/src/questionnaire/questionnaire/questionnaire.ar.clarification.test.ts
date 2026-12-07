import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { QuestionnairePool } from './question';
import { QuestionnaireAr } from './questionnaire.ar';
import { QuestionnaireEvents } from './questionnaire.events';
import {
  clarifyPool,
  lastOtherPool,
  OWNER_INFO,
  refOf,
  stored,
  T0,
} from './questionnaire.fixture';

// «Другое»: выбор варианта с `withText` пишет ответ и включает шаг уточнения
// (`awaitingClarification`); текущий вопрос остаётся, анкета не завершается.
// Уточнение — строка `answer`, «Пропустить» — `skipClarification`.

const at = (n: number) => T0 + n * 1000;

const create = (pool: QuestionnairePool = clarifyPool()) =>
  QuestionnaireAr.restore(stored('in_progress', { questionPool: pool }));
/** Анкета на шаге уточнения: «Другое» выбрано в q1 в момент `at(1)`. */
const onStep = (pool: QuestionnairePool = clarifyPool()) =>
  QuestionnaireAr.restore(
    stored('in_progress', {
      questionPool: pool,
      answers: [{ questionCode: 'q1', answerCode: 'other', answeredAt: at(1) }],
      awaitingClarification: true,
      updatedAt: at(1),
    }),
  );

describe('answer — выбор варианта с withText включает шаг уточнения', () => {
  it('одиночный: ответ записан, текущий прежний, флаг стоит, событий нет', () => {
    const ar = create();
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'other' }));
    expect(ar.snapshot()).toMatchObject({
      status: 'in_progress',
      currentQuestionCode: 'q1',
      awaitingClarification: true,
      answers: [{ questionCode: 'q1', answerCode: 'other', answeredAt: at(1) }],
      updatedAt: at(1),
    });
    expect(ar.pullEvents()).toEqual([]);
  });

  it('одиночный без withText: шага нет, следующий вопрос', () => {
    const ar = create();
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    const state = ar.snapshot();
    expect(state.currentQuestionCode).toBe('q2');
    expect(state).not.toHaveProperty('awaitingClarification');
  });

  it('множественный: withText среди кодов — шаг, текущий прежний', () => {
    const ar = create();
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    expectOk(ar.answer(at(2), { questionCode: 'q2', answer: ['fe', 'other'] }));
    expect(ar.snapshot()).toMatchObject({
      status: 'in_progress',
      currentQuestionCode: 'q2',
      awaitingClarification: true,
    });
    expect(ar.snapshot().answers.at(-1)).toEqual({
      questionCode: 'q2',
      answerCode: 'fe,other',
      answeredAt: at(2),
    });
    expect(ar.pullEvents()).toEqual([]);
  });

  it('множественный без withText среди кодов: шага нет, следующий вопрос', () => {
    const ar = create();
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    expectOk(ar.answer(at(2), { questionCode: 'q2', answer: ['fe', 'be'] }));
    const state = ar.snapshot();
    expect(state.currentQuestionCode).toBe('q3');
    expect(state).not.toHaveProperty('awaitingClarification');
  });

  it('выбор и уточнение сбрасывают флаги простоя', () => {
    const ar = QuestionnaireAr.restore(
      stored('in_progress', {
        questionPool: clarifyPool(),
        warnedAt: T0 + 1,
        continueInvitedAt: T0 + 2,
      }),
    );
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'other' }));
    expect(ar.snapshot()).not.toHaveProperty('warnedAt');
    expect(ar.snapshot()).not.toHaveProperty('continueInvitedAt');
  });
});

describe('answer — уточнение на шаге', () => {
  it('строка пишется в answerText записи; answerCode и answeredAt — от выбора; флаг снят, следующий вопрос', () => {
    const ar = onStep();
    expectOk(ar.answer(at(2), { questionCode: 'q1', answer: 'Свой вариант' }));
    const state = ar.snapshot();
    expect(state.answers).toEqual([
      {
        questionCode: 'q1',
        answerCode: 'other',
        answerText: 'Свой вариант',
        answeredAt: at(1),
      },
    ]);
    expect(state).not.toHaveProperty('awaitingClarification');
    expect(state).toMatchObject({
      currentQuestionCode: 'q2',
      updatedAt: at(2),
    });
    expect(ar.pullEvents()).toEqual([]);
  });

  it('текст принимается как есть: без trim и без предела длины', () => {
    const long = `  ${'я'.repeat(5000)}  `;
    const ar = onStep();
    expectOk(ar.answer(at(2), { questionCode: 'q1', answer: long }));
    expect(ar.snapshot().answers[0]?.answerText).toBe(long);
  });

  it('на последнем вопросе уточнение завершает анкету: одно событие completed без answers', () => {
    const ar = onStep(lastOtherPool());
    expectOk(ar.answer(at(2), { questionCode: 'q1', answer: 'Свой вариант' }));
    expect(ar.snapshot()).toMatchObject({
      status: 'completed',
      currentQuestionCode: null,
      completedAt: at(2),
    });
    expect(ar.snapshot()).not.toHaveProperty('awaitingClarification');
    const events = ar.pullEvents();
    expect(events).toEqual([
      QuestionnaireEvents.completed.make(refOf('standard', OWNER_INFO)),
    ]);
    expect(events[0]?.payload).not.toHaveProperty('answers');
  });

  it.each([
    { title: 'пустая строка', answer: '' },
    { title: 'массив кодов', answer: ['other'] },
    { title: 'пустой массив', answer: [] },
  ])(
    '$title на шаге — QUESTIONNAIRE_INVALID_ANSWER, состояние прежнее',
    ({ answer }) => {
      const ar = onStep();
      ar.pullEvents();
      const before = ar.snapshot();
      const error = expectErr(
        ar.answer(at(2), { questionCode: 'q1', answer }),
        'QUESTIONNAIRE_INVALID_ANSWER',
      );
      expect(error.kind).toBe('validation');
      expect(ar.snapshot()).toEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('ответ на другой вопрос во время шага — QUESTION_NOT_CURRENT раньше ветки уточнения', () => {
    const ar = onStep();
    const before = ar.snapshot();
    expectErr(
      ar.answer(at(2), { questionCode: 'q2', answer: ['fe'] }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    expect(ar.snapshot()).toEqual(before);
  });
});

describe('answer — повторный выбор «Другое»', () => {
  it('запись заменяется целиком: answerText сброшен, answeredAt новый, шаг снова', () => {
    const ar = QuestionnaireAr.restore(
      stored('in_progress', {
        questionPool: clarifyPool(),
        answers: [
          {
            questionCode: 'q1',
            answerCode: 'other',
            answerText: 'Старое уточнение',
            answeredAt: T0,
          },
        ],
      }),
    );
    expectOk(ar.answer(at(5), { questionCode: 'q1', answer: 'other' }));
    const state = ar.snapshot();
    expect(state.answers).toEqual([
      { questionCode: 'q1', answerCode: 'other', answeredAt: at(5) },
    ]);
    expect(state).toMatchObject({
      currentQuestionCode: 'q1',
      awaitingClarification: true,
    });
  });
});

describe('skipClarification', () => {
  it('на шаге: флаг снят, answerText не пишется, следующий вопрос, флаги простоя сброшены', () => {
    const ar = onStep();
    expectOk(ar.skipClarification(at(2), { questionCode: 'q1' }));
    const state = ar.snapshot();
    expect(state.answers).toEqual([
      { questionCode: 'q1', answerCode: 'other', answeredAt: at(1) },
    ]);
    expect(state).not.toHaveProperty('awaitingClarification');
    expect(state).toMatchObject({
      currentQuestionCode: 'q2',
      updatedAt: at(2),
    });
    expect(ar.pullEvents()).toEqual([]);
  });

  it('на последнем вопросе завершает анкету одним событием completed', () => {
    const ar = onStep(lastOtherPool());
    expectOk(ar.skipClarification(at(2), { questionCode: 'q1' }));
    expect(ar.snapshot()).toMatchObject({
      status: 'completed',
      currentQuestionCode: null,
      completedAt: at(2),
    });
    expect(ar.pullEvents()).toEqual([
      QuestionnaireEvents.completed.make(refOf('standard', OWNER_INFO)),
    ]);
  });

  it('не на шаге — QUESTIONNAIRE_CLARIFICATION_NOT_PENDING, состояние прежнее', () => {
    const ar = create();
    const before = ar.snapshot();
    const error = expectErr(
      ar.skipClarification(at(1), { questionCode: 'q1' }),
      'QUESTIONNAIRE_CLARIFICATION_NOT_PENDING',
    );
    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it.each(['invited', 'completed', 'abandoned'] as const)(
    '%s — QUESTIONNAIRE_NOT_IN_PROGRESS',
    (status) => {
      const ar = QuestionnaireAr.restore(
        stored(status, {
          abandonReason: status === 'abandoned' ? 'timeout' : undefined,
        }),
      );
      const before = ar.snapshot();
      expectErr(
        ar.skipClarification(at(1), { questionCode: 'q1' }),
        'QUESTIONNAIRE_NOT_IN_PROGRESS',
      );
      expect(ar.snapshot()).toEqual(before);
    },
  );

  it('чужой questionCode на шаге — QUESTION_NOT_CURRENT, флаг на месте', () => {
    const ar = onStep();
    const before = ar.snapshot();
    expectErr(
      ar.skipClarification(at(2), { questionCode: 'q2' }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    expect(ar.snapshot()).toEqual(before);
  });
});

describe('шаг уточнения переживает восстановление из хранилища', () => {
  const chosen = () => {
    const ar = create();
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'other' }));
    return QuestionnaireAr.restore(ar.snapshot());
  };

  it('skipClarification после restore(snapshot)', () => {
    const ar = chosen();
    expectOk(ar.skipClarification(at(2), { questionCode: 'q1' }));
    expect(ar.snapshot().currentQuestionCode).toBe('q2');
  });

  it('уточнение строкой после restore(snapshot)', () => {
    const ar = chosen();
    expectOk(ar.answer(at(2), { questionCode: 'q1', answer: 'Текст' }));
    expect(ar.snapshot().answers[0]?.answerText).toBe('Текст');
  });
});
