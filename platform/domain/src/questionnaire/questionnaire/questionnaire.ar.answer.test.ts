import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { QuestionnairePool } from './question';
import { QuestionnaireAr } from './questionnaire.ar';
import { QuestionnaireEvents } from './questionnaire.events';
import {
  jumpPool,
  mixedPool,
  OWNER_INFO,
  QUESTIONNAIRE,
  RESPONDENT,
  refOf,
  simplePool,
  stored,
  T0,
} from './questionnaire.fixture';

// Контракт `answer(at, { questionCode, answer })` (Ф2, решение 3 брифа): ответ на
// текущий вопрос по коду вопроса. Порядок проверок: статус → «текущий ли вопрос» →
// форма ответа (`buildValidationSchema`). Черновик `draftAnswers` не читается и
// не пишется; отклонённый вызов ничего не меняет.

const at = (n: number) => T0 + n * 1000;
type Answer = string | string[];

const create = (pool: QuestionnairePool = simplePool()) =>
  QuestionnaireAr.restore(stored('in_progress', { questionPool: pool }));
/** Анкета `mixedPool` на текстовом вопросе q3 (q1 → yes, q2 → fe,be). */
const atText = () =>
  QuestionnaireAr.restore(
    stored('in_progress', {
      questionPool: mixedPool(),
      currentQuestionCode: 'q3',
      answers: [
        { questionCode: 'q1', answerCode: 'yes', answeredAt: T0 },
        { questionCode: 'q2', answerCode: 'fe,be', answeredAt: T0 },
      ],
    }),
  );
const atMultiple = () =>
  QuestionnaireAr.restore(
    stored('in_progress', {
      questionPool: mixedPool(),
      currentQuestionCode: 'q2',
      answers: [{ questionCode: 'q1', answerCode: 'yes', answeredAt: T0 }],
    }),
  );

/** Множественный `days` и условный вопрос, показываемый при ответе `mon`. */
const daysPool: QuestionnairePool = {
  questions: [
    {
      question: 'Дни',
      questionCode: 'days',
      type: 'choice',
      multiple: true,
      answers: [
        { answerCode: 'mon', answer: 'Пн' },
        { answerCode: 'tue', answer: 'Вт' },
      ],
    },
    {
      question: 'Про понедельник',
      questionCode: 'mon_followup',
      type: 'text',
      condition: { questionCode: 'days', answerCodes: ['mon'] },
    },
    { question: 'Итог', questionCode: 'final', type: 'text' },
  ],
};

/** Пул из одного вопроса: единственный ответ завершает анкету. */
function singleQuestionPool(): QuestionnairePool {
  const [first] = simplePool().questions;
  if (!first) throw new Error('в simplePool нет вопросов');
  return { ...simplePool(), questions: [first] };
}

describe('answer — принятые ответы', () => {
  it('одиночный выбор: ответ записан, answeredAt = at, следующий вопрос текущий', () => {
    const ar = create();
    expectOk(ar.answer(at(5), { questionCode: 'q1', answer: 'yes' }));
    const state = ar.snapshot();
    expect(state.answers).toEqual([
      { questionCode: 'q1', answerCode: 'yes', answeredAt: at(5) },
    ]);
    expect(state).toMatchObject({
      status: 'in_progress',
      currentQuestionCode: 'q2',
      updatedAt: at(5),
    });
    expect(ar.pullEvents()).toEqual([]);
  });

  it('текст: answerCode = text, answerText сохранён как есть', () => {
    const ar = atText();
    expectOk(ar.answer(at(1), { questionCode: 'q3', answer: 'Я разработчик' }));
    expect(ar.snapshot().answers.at(-1)).toEqual({
      questionCode: 'q3',
      answerCode: 'text',
      answerText: 'Я разработчик',
      answeredAt: at(1),
    });
  });

  it('текст из одних пробелов принимается как сейчас: движок не меняется', () => {
    const ar = atText();
    expectOk(ar.answer(at(1), { questionCode: 'q3', answer: '   ' }));
    expect(ar.snapshot().answers.at(-1)).toMatchObject({
      answerCode: 'text',
      answerText: '   ',
    });
  });

  it('множественный выбор массивом: answerCode — коды через запятую в порядке ввода', () => {
    const ar = atMultiple();
    expectOk(ar.answer(at(1), { questionCode: 'q2', answer: ['be', 'fe'] }));
    expect(ar.snapshot().answers.at(-1)).toEqual({
      questionCode: 'q2',
      answerCode: 'be,fe',
      answeredAt: at(1),
    });
    expect(ar.snapshot().currentQuestionCode).toBe('q3');
  });

  it('множественный выбор: дубли схлопываются с сохранением порядка', () => {
    const ar = atMultiple();
    expectOk(
      ar.answer(at(1), { questionCode: 'q2', answer: ['fe', 'be', 'fe'] }),
    );
    expect(ar.snapshot().answers.at(-1)?.answerCode).toBe('fe,be');
  });

  it('множественный выбор из одного кода — answerCode без запятой', () => {
    const ar = atMultiple();
    expectOk(ar.answer(at(1), { questionCode: 'q2', answer: ['be'] }));
    expect(ar.snapshot().answers.at(-1)?.answerCode).toBe('be');
  });

  it('множественный ответ читается условием any-of: вопрос показан при любом из кодов', () => {
    const ar = QuestionnaireAr.restore(
      stored('in_progress', {
        questionPool: daysPool,
        currentQuestionCode: 'days',
      }),
    );
    expectOk(
      ar.answer(at(1), { questionCode: 'days', answer: ['tue', 'mon'] }),
    );
    expect(ar.snapshot().currentQuestionCode).toBe('mon_followup');
  });

  it('условный вопрос пропускается, если ответ не пересекается с условием', () => {
    const ar = QuestionnaireAr.restore(
      stored('in_progress', {
        questionPool: daysPool,
        currentQuestionCode: 'days',
      }),
    );
    expectOk(ar.answer(at(1), { questionCode: 'days', answer: ['tue'] }));
    expect(ar.snapshot().currentQuestionCode).toBe('final');
  });

  it('ветка по пулу: ответ intensity ведёт к вопросу своей ветки', () => {
    const at7 = () =>
      QuestionnaireAr.restore(
        stored('in_progress', {
          questionPool: jumpPool(),
          currentQuestionCode: 'intensity',
          answers: [],
        }),
      );
    const base = at7();
    expectOk(base.answer(at(1), { questionCode: 'intensity', answer: 'base' }));
    expect(base.snapshot().currentQuestionCode).toBe('base_days');
    const intensive = at7();
    expectOk(
      intensive.answer(at(1), {
        questionCode: 'intensity',
        answer: 'intensive',
      }),
    );
    expect(intensive.snapshot().currentQuestionCode).toBe('intensive_time');
  });
});

describe('answer — завершение', () => {
  const finish = () => {
    const ar = create(
      simplePool({ completionText: 'Спасибо! Анкета принята.' }),
    );
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    ar.pullEvents();
    expectOk(ar.answer(at(100), { questionCode: 'q2', answer: 'ok' }));
    return ar;
  };

  it('последний ответ: статус completed, completedAt и updatedAt = at, вопроса нет', () => {
    const ar = finish();
    expect(ar.snapshot()).toMatchObject({
      status: 'completed',
      currentQuestionCode: null,
      completedAt: at(100),
      updatedAt: at(100),
    });
    expect(ar.snapshot().answers).toHaveLength(2);
  });

  it('единственное событие completed { kind: standard, ownerInfo } без answers', () => {
    const events = finish().pullEvents();
    expect(events).toEqual([
      QuestionnaireEvents.completed.make(refOf('standard', OWNER_INFO)),
    ]);
    expect(events[0]?.payload).not.toHaveProperty('answers');
    expect(events[0]?.payload).toMatchObject({
      questionnaireId: QUESTIONNAIRE,
      respondentId: RESPONDENT,
    });
  });

  it('промежуточный ответ события не публикует', () => {
    const ar = create();
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'no' }));
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('answer — NOT_IN_PROGRESS (проверка статуса — первая)', () => {
  it.each(['invited', 'completed', 'abandoned'] as const)(
    '%s — QUESTIONNAIRE_NOT_IN_PROGRESS, состояние и события не меняются',
    (status) => {
      const ar = QuestionnaireAr.restore(
        stored(status, {
          abandonReason: status === 'abandoned' ? 'timeout' : undefined,
        }),
      );
      const before = ar.snapshot();
      const error = expectErr(
        ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }),
        'QUESTIONNAIRE_NOT_IN_PROGRESS',
      );
      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('закрытая анкета с неизвестным кодом вопроса и невалидным ответом — всё равно NOT_IN_PROGRESS', () => {
    const ar = QuestionnaireAr.restore(
      stored('completed', { completedAt: T0 }),
    );
    expectErr(
      ar.answer(at(1), { questionCode: 'нет-такого', answer: [] }),
      'QUESTIONNAIRE_NOT_IN_PROGRESS',
    );
  });

  it('второй ответ после завершения не записан, события нет', () => {
    const ar = create(singleQuestionPool());
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    ar.pullEvents();
    const before = ar.snapshot();
    expectErr(
      ar.answer(at(2), { questionCode: 'q1', answer: 'no' }),
      'QUESTIONNAIRE_NOT_IN_PROGRESS',
    );
    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('answer — QUESTION_NOT_CURRENT (критерий 3 spec)', () => {
  const answeredFirst = () => {
    const ar = create();
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    return ar;
  };

  it('вопрос из пула, но не текущий (впереди) — отказ вида conflict, состояние прежнее', () => {
    const ar = create();
    const before = ar.snapshot();
    const error = expectErr(
      ar.answer(at(1), { questionCode: 'q2', answer: 'ok' }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('повтор ответа на уже принятый вопрос — отказ, второй ответ не записан', () => {
    const ar = answeredFirst();
    const before = ar.snapshot();
    expectErr(
      ar.answer(at(2), { questionCode: 'q1', answer: 'yes' }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    expect(ar.snapshot()).toEqual(before);
    expect(ar.snapshot().answers).toHaveLength(1);
  });

  it('закрытый вопрос с ответом, совпавшим с вариантом текущего, — отказ, ответ не записан', () => {
    const ar = answeredFirst();
    const before = ar.snapshot();
    // Текущий — q2 с вариантом `ok`: код `ok` допустим для q2, но адресован закрытому q1.
    expectErr(
      ar.answer(at(2), { questionCode: 'q1', answer: 'ok' }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
    expect(ar.snapshot()).toEqual(before);
  });

  it('код не из пула — отказ, а не исключение движка', () => {
    const ar = create();
    expectErr(
      ar.answer(at(1), { questionCode: 'нет-такого', answer: 'yes' }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
  });

  it('чужой вопрос с невалидным ответом — QUESTION_NOT_CURRENT идёт раньше INVALID_ANSWER', () => {
    const ar = create();
    expectErr(
      ar.answer(at(1), { questionCode: 'q2', answer: ['мусор'] }),
      'QUESTIONNAIRE_QUESTION_NOT_CURRENT',
    );
  });
});

describe('answer — INVALID_ANSWER', () => {
  type Row = {
    title: string;
    ar: () => QuestionnaireAr;
    questionCode: string;
    answer: unknown;
  };

  it.each<Row>([
    {
      title: 'одиночный: код не из вариантов',
      ar: create,
      questionCode: 'q1',
      answer: 'alien',
    },
    {
      title: 'одиночный: пустая строка',
      ar: create,
      questionCode: 'q1',
      answer: '',
    },
    {
      title: 'одиночный: массив вместо кода',
      ar: create,
      questionCode: 'q1',
      answer: ['yes'],
    },
    {
      title: 'одиночный: не строка',
      ar: create,
      questionCode: 'q1',
      answer: 42,
    },
    {
      title: 'множественный: пустой выбор',
      ar: atMultiple,
      questionCode: 'q2',
      answer: [],
    },
    {
      title: 'множественный: строка вместо массива',
      ar: atMultiple,
      questionCode: 'q2',
      answer: 'fe',
    },
    {
      title: 'множественный: среди кодов есть неизвестный',
      ar: atMultiple,
      questionCode: 'q2',
      answer: ['fe', 'alien'],
    },
    {
      title: 'текст: пустая строка',
      ar: atText,
      questionCode: 'q3',
      answer: '',
    },
    {
      title: 'текст: массив вместо строки',
      ar: atText,
      questionCode: 'q3',
      answer: ['текст'],
    },
  ])('$title — QUESTIONNAIRE_INVALID_ANSWER, состояние не меняется', (row) => {
    const ar = row.ar();
    const before = ar.snapshot();
    const error = expectErr(
      ar.answer(at(1), {
        questionCode: row.questionCode,
        answer: row.answer as Answer,
      }),
      'QUESTIONNAIRE_INVALID_ANSWER',
    );
    expect(error.kind).toBe('validation');
    expect(error.payload).toBeUndefined();
    expect(ar.snapshot()).toEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });
});

describe('answer — черновик draftAnswers не читается и не пишется (критерий 4)', () => {
  const withDraft = (current: string, draft: Record<string, string>) =>
    QuestionnaireAr.restore(
      stored('in_progress', {
        questionPool: mixedPool(),
        currentQuestionCode: current,
        draftAnswers: draft,
        answers:
          current === 'q1'
            ? []
            : [{ questionCode: 'q1', answerCode: 'yes', answeredAt: T0 }],
      }),
    );

  it('одиночный ответ: draftAnswers до и после равны', () => {
    const draft = { q2: 'fe' };
    const ar = withDraft('q1', draft);
    expectOk(ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }));
    expect(ar.snapshot().draftAnswers).toEqual(draft);
  });

  it('множественный ответ не берёт выбор из черновика и не очищает его', () => {
    const draft = { q2: 'fe' };
    const ar = withDraft('q2', draft);
    expectOk(ar.answer(at(1), { questionCode: 'q2', answer: ['be'] }));
    expect(ar.snapshot().answers.at(-1)?.answerCode).toBe('be');
    expect(ar.snapshot().draftAnswers).toEqual(draft);
  });

  it('отклонённый ответ черновик не трогает', () => {
    const draft = { q2: 'fe' };
    const ar = withDraft('q2', draft);
    expectErr(
      ar.answer(at(1), { questionCode: 'q2', answer: [] }),
      'QUESTIONNAIRE_INVALID_ANSWER',
    );
    expect(ar.snapshot().draftAnswers).toEqual(draft);
  });
});

describe('answer — повреждённая запись', () => {
  it('in_progress без текущего вопроса — исключение, а не штатный отказ', () => {
    const ar = QuestionnaireAr.restore(
      stored('in_progress', { currentQuestionCode: null }),
    );
    expect(() =>
      ar.answer(at(1), { questionCode: 'q1', answer: 'yes' }),
    ).toThrow('статус in_progress без текущего вопроса');
  });

  it('текущий вопрос вне пула — исключение, а не штатный отказ', () => {
    const ar = QuestionnaireAr.restore(
      stored('in_progress', { currentQuestionCode: 'нет-такого' }),
    );
    expect(() =>
      ar.answer(at(1), { questionCode: 'нет-такого', answer: 'yes' }),
    ).toThrow('не найден в пуле');
  });
});
