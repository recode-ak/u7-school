import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { QuestionnairePool } from './question';
import { QuestionnaireAr } from './questionnaire.ar';
import { clarifyPool, mixedPool, stored, T0 } from './questionnaire.fixture';

// `goBack(at, { questionCode })`: текущим становится вопрос маршрута перед
// текущим. Ответы не меняются, шаг уточнения снят. Порядок отказов: статус →
// «текущий ли вопрос» → «есть ли предыдущий».

const at = (n: number) => T0 + n * 1000;

const yes = { questionCode: 'q1', answerCode: 'yes', answeredAt: T0 };
const fe = { questionCode: 'q2', answerCode: 'fe,be', answeredAt: T0 };

/** `mixedPool` (q1 → q2 → q3), текущий — `current`, ответы — до него. */
const mixedAt = (current: 'q1' | 'q2' | 'q3') =>
  QuestionnaireAr.restore(
    stored('in_progress', {
      questionPool: mixedPool(),
      currentQuestionCode: current,
      answers: { q1: [], q2: [yes], q3: [yes, fe] }[current],
    }),
  );
const restoreWith = (
  pool: QuestionnairePool,
  extra: Parameters<typeof stored>[1],
) =>
  QuestionnaireAr.restore(
    stored('in_progress', { questionPool: pool, ...extra }),
  );

describe('goBack — переход к предыдущему вопросу', () => {
  it('со 2-го вопроса: текущий — первый, ответы не изменились, событий нет', () => {
    const ar = mixedAt('q2');
    const before = ar.snapshot().answers;
    expectOk(ar.goBack(at(1), { questionCode: 'q2' }));
    expect(ar.snapshot()).toMatchObject({
      status: 'in_progress',
      currentQuestionCode: 'q1',
      updatedAt: at(1),
    });
    expect(ar.snapshot().answers).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
    expect(ar.respondentView().question).not.toHaveProperty('hasPrevious');
  });

  it('с 3-го вопроса: текущий — второй, hasPrevious в виде', () => {
    const ar = mixedAt('q3');
    expectOk(ar.goBack(at(1), { questionCode: 'q3' }));
    expect(ar.snapshot().currentQuestionCode).toBe('q2');
    expect(ar.snapshot().answers).toEqual([yes, fe]);
    expect(ar.respondentView().question).toMatchObject({
      code: 'q2',
      hasPrevious: true,
    });
  });

  it('цепочкой до первого вопроса; на первом — QUESTIONNAIRE_NO_PREVIOUS_QUESTION', () => {
    const ar = mixedAt('q3');
    expectOk(ar.goBack(at(1), { questionCode: 'q3' }));
    expectOk(ar.goBack(at(2), { questionCode: 'q2' }));
    expect(ar.snapshot().currentQuestionCode).toBe('q1');
    const before = ar.snapshot();
    const error = expectErr(
      ar.goBack(at(3), { questionCode: 'q1' }),
      'QUESTIONNAIRE_NO_PREVIOUS_QUESTION',
    );
    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('успех сбрасывает warnedAt и continueInvitedAt', () => {
    const ar = restoreWith(mixedPool(), {
      currentQuestionCode: 'q2',
      answers: [yes],
      warnedAt: T0 + 1,
      continueInvitedAt: T0 + 2,
    });
    expectOk(ar.goBack(at(1), { questionCode: 'q2' }));
    expect(ar.snapshot()).not.toHaveProperty('warnedAt');
    expect(ar.snapshot()).not.toHaveProperty('continueInvitedAt');
  });
});

describe('goBack — отказы не меняют состояние', () => {
  it.each(['invited', 'completed', 'abandoned'] as const)(
    '%s — QUESTIONNAIRE_NOT_IN_PROGRESS',
    (status) => {
      const ar = QuestionnaireAr.restore(
        stored(status, {
          abandonReason: status === 'abandoned' ? 'timeout' : undefined,
        }),
      );
      const before = ar.snapshot();
      const error = expectErr(
        ar.goBack(at(1), { questionCode: 'q1' }),
        'QUESTIONNAIRE_NOT_IN_PROGRESS',
      );
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('чужой questionCode — QUESTION_NOT_CURRENT; на первом вопросе он идёт раньше NO_PREVIOUS_QUESTION', () => {
    const ar = mixedAt('q2');
    const before = ar.snapshot();
    expectErr(
      ar.goBack(at(1), { questionCode: 'q3' }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    expect(ar.snapshot()).toEqual(before);
    expectErr(
      mixedAt('q1').goBack(at(1), { questionCode: 'q2' }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
  });

  it('двойное нажатие «Пред.»: второй вызов с тем же кодом — QUESTION_NOT_CURRENT, назад на два вопроса не уходит', () => {
    const ar = mixedAt('q3');
    expectOk(ar.goBack(at(1), { questionCode: 'q3' }));
    expectErr(
      ar.goBack(at(2), { questionCode: 'q3' }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    expect(ar.snapshot().currentQuestionCode).toBe('q2');
  });
});

describe('goBack — с шага уточнения', () => {
  const stepAt = (current: 'q1' | 'q2') =>
    restoreWith(clarifyPool(), {
      currentQuestionCode: current,
      answers:
        current === 'q1'
          ? [{ questionCode: 'q1', answerCode: 'other', answeredAt: T0 }]
          : [
              { questionCode: 'q1', answerCode: 'yes', answeredAt: T0 },
              { questionCode: 'q2', answerCode: 'fe,other', answeredAt: T0 },
            ],
      awaitingClarification: true,
    });

  it('к прошлому вопросу: флаг снят, запись выбора осталась', () => {
    const ar = stepAt('q2');
    const before = ar.snapshot().answers;
    expectOk(ar.goBack(at(1), { questionCode: 'q2' }));
    expect(ar.snapshot().currentQuestionCode).toBe('q1');
    expect(ar.snapshot()).not.toHaveProperty('awaitingClarification');
    expect(ar.snapshot().answers).toEqual(before);
  });

  it('на первом вопросе с шагом — NO_PREVIOUS_QUESTION, флаг на месте', () => {
    const ar = stepAt('q1');
    const before = ar.snapshot();
    expectErr(
      ar.goBack(at(1), { questionCode: 'q1' }),
      'QUESTIONNAIRE_NO_PREVIOUS_QUESTION',
    );
    expect(ar.snapshot()).toEqual(before);
    expect(ar.snapshot().awaitingClarification).toBe(true);
  });
});
