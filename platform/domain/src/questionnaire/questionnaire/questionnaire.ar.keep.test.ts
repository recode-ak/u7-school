import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { QuestionnairePool } from './question';
import { type KeepAnswerError, QuestionnaireAr } from './questionnaire.ar';
import { QuestionnaireEvents } from './questionnaire.events';
import {
  clarifyPool,
  lastOtherPool,
  mixedPool,
  OWNER_INFO,
  refOf,
  stored,
  T0,
} from './questionnaire.fixture';

// `keepAnswer(at, { questionCode })`: «оставить» прежний ответ текущего
// вопроса. Запись не меняется (answeredAt и answerText целы), дальше — следующий
// вопрос маршрута или завершение.

const at = (n: number) => T0 + n * 1000;
const OLD = T0 - 5000;

const restoreWith = (
  pool: QuestionnairePool,
  extra: Parameters<typeof stored>[1],
) =>
  QuestionnaireAr.restore(
    stored('in_progress', { questionPool: pool, ...extra }),
  );

describe('keepAnswer — оставить прежний ответ', () => {
  it('запись нетронута, следующий вопрос — по одному, даже если на него есть ответ; флаги простоя сброшены', () => {
    const answers = [
      { questionCode: 'q1', answerCode: 'yes', answeredAt: OLD },
      { questionCode: 'q2', answerCode: 'fe', answeredAt: OLD },
    ];
    const ar = restoreWith(mixedPool(), {
      currentQuestionCode: 'q1',
      answers,
      warnedAt: T0 + 1,
    });
    expectOk(ar.keepAnswer(at(1), { questionCode: 'q1' }));
    const state = ar.snapshot();
    expect(state.answers).toEqual(answers);
    expect(state).toMatchObject({
      status: 'in_progress',
      currentQuestionCode: 'q2',
      updatedAt: at(1),
    });
    expect(state).not.toHaveProperty('warnedAt');
    expect(ar.pullEvents()).toEqual([]);
  });

  it('у «Другое» уточнение сохраняется: answerText и answeredAt целы, шага нет', () => {
    const answers = [
      {
        questionCode: 'q1',
        answerCode: 'other',
        answerText: 'Своё',
        answeredAt: OLD,
      },
    ];
    const ar = restoreWith(clarifyPool(), {
      currentQuestionCode: 'q1',
      answers,
    });
    expectOk(ar.keepAnswer(at(1), { questionCode: 'q1' }));
    expect(ar.snapshot().answers).toEqual(answers);
    expect(ar.snapshot()).not.toHaveProperty('awaitingClarification');
    expect(ar.snapshot().currentQuestionCode).toBe('q2');
  });

  it('в конце маршрута завершает анкету одним событием completed', () => {
    const ar = restoreWith(lastOtherPool(), {
      currentQuestionCode: 'q1',
      answers: [{ questionCode: 'q1', answerCode: 'yes', answeredAt: OLD }],
    });
    expectOk(ar.keepAnswer(at(1), { questionCode: 'q1' }));
    expect(ar.snapshot()).toMatchObject({
      status: 'completed',
      currentQuestionCode: null,
      completedAt: at(1),
    });
    expect(ar.pullEvents()).toEqual([
      QuestionnaireEvents.completed.make(refOf('standard', OWNER_INFO)),
    ]);
  });
});

describe('keepAnswer — отказы не меняют состояние', () => {
  const refused = (
    ar: QuestionnaireAr,
    code: KeepAnswerError['code'],
    input = 'q1',
  ) => {
    const before = ar.snapshot();
    const error = expectErr(
      ar.keepAnswer(at(1), { questionCode: input }),
      code,
    );
    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  };

  it('у текущего нет записи ответа — QUESTIONNAIRE_NO_ANSWER_TO_KEEP', () => {
    refused(
      restoreWith(mixedPool(), { currentQuestionCode: 'q1', answers: [] }),
      'QUESTIONNAIRE_NO_ANSWER_TO_KEEP',
    );
  });

  it('ждётся уточнение — QUESTIONNAIRE_NO_ANSWER_TO_KEEP', () => {
    refused(
      restoreWith(clarifyPool(), {
        currentQuestionCode: 'q1',
        answers: [{ questionCode: 'q1', answerCode: 'other', answeredAt: T0 }],
        awaitingClarification: true,
      }),
      'QUESTIONNAIRE_NO_ANSWER_TO_KEEP',
    );
  });

  it('чужой questionCode — QUESTION_NOT_CURRENT', () => {
    refused(
      restoreWith(mixedPool(), {
        currentQuestionCode: 'q1',
        answers: [{ questionCode: 'q1', answerCode: 'yes', answeredAt: T0 }],
      }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
      'q2',
    );
  });

  it.each(['invited', 'completed', 'abandoned'] as const)(
    '%s — QUESTIONNAIRE_NOT_IN_PROGRESS',
    (status) => {
      refused(
        QuestionnaireAr.restore(
          stored(status, {
            abandonReason: status === 'abandoned' ? 'timeout' : undefined,
          }),
        ),
        'QUESTIONNAIRE_NOT_IN_PROGRESS',
      );
    },
  );
});
