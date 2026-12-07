import { describe, expect, test } from 'bun:test';
import * as v from 'valibot';
import type { Question } from './question';
import { chainPool, jumpQuestions } from './questionnaire.fixture';
import type { AnswerVo } from './questionnaire.state';
import { QuestionnaireEngine } from './questionnaire-engine';

describe('QuestionnaireEngine', () => {
  test('buildValidationSchema для text — валидирует непустую строку', () => {
    const engine = new QuestionnaireEngine([
      { question: 'Текстовый вопрос', questionCode: 'text_q', type: 'text' },
    ]);
    const schema = engine.buildValidationSchema('text_q');
    expect(() => v.parse(schema, 'hello')).not.toThrow();
    expect(() => v.parse(schema, '')).toThrow();
  });

  test('buildValidationSchema для multiple — валидирует массив', () => {
    const engine = new QuestionnaireEngine([
      {
        question: 'Q1',
        questionCode: 'q1',
        type: 'choice',
        multiple: true,
        answers: [
          { answer: 'A', answerCode: 'a' },
          { answer: 'B', answerCode: 'b' },
        ],
      },
    ]);
    const schema = engine.buildValidationSchema('q1');
    expect(() => v.parse(schema, ['a'])).not.toThrow();
    expect(() => v.parse(schema, ['a', 'b'])).not.toThrow();
    expect(() => v.parse(schema, [])).toThrow();
    expect(() => v.parse(schema, ['c'])).toThrow();
  });

  test('падает при дублирующемся questionCode', () => {
    const pool: Question[] = [
      { question: 'Q1', questionCode: 'dup', type: 'text' },
      { question: 'Q2', questionCode: 'dup', type: 'text' },
    ];
    expect(() => new QuestionnaireEngine(pool)).toThrow(
      'Дублирующийся questionCode: dup',
    );
  });

  test('падает при невалидном condition.questionCode', () => {
    const pool: Question[] = [
      {
        question: 'Q1',
        questionCode: 'q1',
        type: 'choice',
        multiple: false,
        answers: [{ answer: 'A', answerCode: 'a' }],
      },
      {
        question: 'Q2',
        questionCode: 'q2',
        type: 'choice',
        multiple: false,
        condition: { questionCode: 'missing', answerCodes: ['a'] },
        answers: [{ answer: 'B', answerCode: 'b' }],
      },
    ];
    expect(() => new QuestionnaireEngine(pool)).toThrow(
      'condition в вопросе "q2" ссылается на несуществующий questionCode: missing',
    );
  });

  test('падает если condition ссылается на более поздний вопрос («вперёд»)', () => {
    const pool: Question[] = [
      {
        question: 'Q1',
        questionCode: 'q1',
        type: 'choice',
        multiple: false,
        condition: { questionCode: 'q2', answerCodes: ['b'] },
        answers: [{ answer: 'A', answerCode: 'a' }],
      },
      {
        question: 'Q2',
        questionCode: 'q2',
        type: 'choice',
        multiple: false,
        answers: [{ answer: 'B', answerCode: 'b' }],
      },
    ];
    expect(() => new QuestionnaireEngine(pool)).toThrow(
      'condition в вопросе "q1" ссылается на вопрос, стоящий позже в пуле: q2',
    );
  });

  test('падает если condition ссылается на самого себя', () => {
    const pool: Question[] = [
      {
        question: 'Q1',
        questionCode: 'q1',
        type: 'choice',
        multiple: false,
        condition: { questionCode: 'q1', answerCodes: ['a'] },
        answers: [{ answer: 'A', answerCode: 'a' }],
      },
    ];
    expect(() => new QuestionnaireEngine(pool)).toThrow(
      'condition в вопросе "q1" ссылается на вопрос, стоящий позже в пуле: q1',
    );
  });

  test('падает если text-вопрос содержит answers', () => {
    const raw = [
      {
        question: 'Текстовый',
        questionCode: 't1',
        type: 'text',
        answers: [{ answer: 'Лишнее', answerCode: 'x' }],
      },
    ];
    expect(() => new QuestionnaireEngine(raw as any)).toThrow(
      'Текстовый вопрос "t1" не должен содержать answers',
    );
  });

  test('getNextQuestion находит следующий вопрос по порядку', () => {
    const pool: Question[] = [
      { question: 'Q1', questionCode: 'q1', type: 'text' },
      { question: 'Q2', questionCode: 'q2', type: 'text' },
    ];
    const engine = new QuestionnaireEngine(pool);

    const next = engine.getNextQuestion(null, []);
    expect(next?.questionCode).toBe('q1');

    const next2 = engine.getNextQuestion('q1', [
      {
        questionCode: 'q1',
        answerCode: 'text',
        answerText: 'hello',
        answeredAt: Date.parse('2024-01-01T00:00Z'),
      },
    ]);
    expect(next2?.questionCode).toBe('q2');

    const next3 = engine.getNextQuestion('q2', []);
    expect(next3).toBeNull();
  });

  test('getNextQuestion учитывает условия (ветвление)', () => {
    const pool: Question[] = [
      {
        question: 'Q1',
        questionCode: 'q1',
        type: 'choice',
        multiple: false,
        answers: [
          { answer: 'Yes', answerCode: 'yes' },
          { answer: 'No', answerCode: 'no' },
        ],
      },
      {
        question: 'Q2',
        questionCode: 'q2',
        type: 'text',
        condition: { questionCode: 'q1', answerCodes: ['yes'] },
      },
      { question: 'Q3', questionCode: 'q3', type: 'text' },
    ];
    const engine = new QuestionnaireEngine(pool);

    const baseAnswer = { answeredAt: Date.parse('2024-01-01T00:00Z') };

    // С ответом 'yes' -> q2
    const nextWithYes = engine.getNextQuestion('q1', [
      {
        ...baseAnswer,
        questionCode: 'q1',
        answerCode: 'yes',
        answerText: 'Yes',
      },
    ]);
    expect(nextWithYes?.questionCode).toBe('q2');

    // С ответом 'no' -> пропускает q2, идёт в q3
    const nextWithNo = engine.getNextQuestion('q1', [
      { ...baseAnswer, questionCode: 'q1', answerCode: 'no', answerText: 'No' },
    ]);
    expect(nextWithNo?.questionCode).toBe('q3');
  });
});

describe('QuestionnaireEngine.getNextQuestion — any-of на multiple-вопросах', () => {
  const pool: Question[] = [
    {
      question: 'Дни недели',
      questionCode: 'days',
      type: 'choice',
      multiple: true,
      answers: [
        { answer: 'Пн', answerCode: 'mon' },
        { answer: 'Вт', answerCode: 'tue' },
        { answer: 'Ср', answerCode: 'wed' },
      ],
    },
    {
      question: 'Только для понедельника',
      questionCode: 'mon_followup',
      type: 'text',
      condition: { questionCode: 'days', answerCodes: ['mon'] },
    },
    { question: 'Финальный', questionCode: 'final', type: 'text' },
  ];

  const answeredAt = Date.parse('2024-01-01T00:00Z');
  const daysAnswer = (answerCode: string): AnswerVo[] => [
    { questionCode: 'days', answerCode, answeredAt },
  ];

  test("multiple-ответ 'mon,wed' матчится с condition answerCodes: ['mon']", () => {
    const engine = new QuestionnaireEngine(pool);
    const next = engine.getNextQuestion('days', daysAnswer('mon,wed'));
    expect(next?.questionCode).toBe('mon_followup');
  });

  test("multiple-ответ 'tue,mon' матчится, даже если мон не первый", () => {
    const engine = new QuestionnaireEngine(pool);
    const next = engine.getNextQuestion('days', daysAnswer('tue,mon'));
    expect(next?.questionCode).toBe('mon_followup');
  });

  test("multiple-ответ 'tue,wed' без пересечения — вопрос пропускается", () => {
    const engine = new QuestionnaireEngine(pool);
    const next = engine.getNextQuestion('days', daysAnswer('tue,wed'));
    expect(next?.questionCode).toBe('final');
  });
});

const answeredAt = Date.parse('2024-01-01T00:00Z');
const answer = (questionCode: string, answerCode: string): AnswerVo => ({
  questionCode,
  answerCode,
  answeredAt,
});

// Ответы на все вопросы до intensity включительно (как в реальном флоу)
const baseAnswers: AnswerVo[] = [
  answer('how_found', 'telegram'),
  answer('interest_reason', 'professionals'),
  answer('experience', 'beginner'),
  answer('language', 'js_ts'),
  answer('format', 'offline'),
  answer('goals', 'fullstack'),
  answer('intensity', 'base'),
];

const intensiveAnswers: AnswerVo[] = baseAnswers.map((a) =>
  a.questionCode === 'intensity' ? answer('intensity', 'intensive') : a,
);

const beforeIntensity = [
  'how_found',
  'interest_reason',
  'experience',
  'language',
  'format',
  'goals',
];

describe('QuestionnaireEngine.getProgress — позиция по маршруту', () => {
  test('индекс и total считаются по активной ветке (base — 10, intensive — 9)', () => {
    const engine = new QuestionnaireEngine(jumpQuestions());
    expect(engine.getProgress('base_time', baseAnswers)).toEqual({
      index: 9,
      total: 10,
    });
    expect(engine.getProgress('intensive_time', intensiveAnswers)).toEqual({
      index: 8,
      total: 9,
    });
  });
});

describe('QuestionnaireEngine.getProgress', () => {
  const pool: Question[] = [
    { question: 'Один', questionCode: 'q1', type: 'text' },
    { question: 'Два', questionCode: 'q2', type: 'text' },
  ];

  test('неизвестный код вопроса — undefined', () => {
    const engine = new QuestionnaireEngine(pool);
    expect(engine.getProgress('nope', [])).toBeUndefined();
  });
});

describe('QuestionnaireEngine.route — маршрут по ответам', () => {
  const jump = () => new QuestionnaireEngine(jumpQuestions());
  const chain = () => new QuestionnaireEngine(chainPool().questions);

  test('ветка base: 10 кодов в порядке показа', () => {
    expect(jump().route(baseAnswers)).toEqual([
      ...beforeIntensity,
      'intensity',
      'base_days',
      'base_time',
      'goal_text',
    ]);
  });

  test('ветка intensive: 9 кодов без base_days и base_time', () => {
    expect(jump().route(intensiveAnswers)).toEqual([
      ...beforeIntensity,
      'intensity',
      'intensive_time',
      'goal_text',
    ]);
  });

  test('до ответа на intensity условные вопросы не в маршруте: 8 кодов', () => {
    expect(jump().route(baseAnswers.slice(0, 6))).toEqual([
      ...beforeIntensity,
      'intensity',
      'goal_text',
    ]);
  });

  test('цепочка: ответ q1 = a, q2 = x включает q2 и q3', () => {
    expect(
      chain().route([answer('q1', 'a'), answer('q2', 'x'), answer('q3', 'm')]),
    ).toEqual(['q1', 'q2', 'q3', 'q4']);
  });

  test('цепочка рвётся целиком: смена q1 на b выбрасывает q2 и q3, висячий ответ q2 не возвращает q3', () => {
    expect(
      chain().route([answer('q1', 'b'), answer('q2', 'x'), answer('q3', 'm')]),
    ).toEqual(['q1', 'q4']);
  });

  test('getNextQuestion и getProgress идут по маршруту: висячий ответ q2 не включает q3', () => {
    const engine = chain();
    const answers = [answer('q1', 'b'), answer('q2', 'x')];
    expect(engine.getNextQuestion('q1', answers)?.questionCode).toBe('q4');
    expect(engine.getProgress('q3', answers)).toBeUndefined();
    expect(engine.getProgress('q4', answers)).toEqual({ index: 2, total: 2 });
  });
});

describe('QuestionnaireEngine.retainOnRoute — снятие ответов вне маршрута', () => {
  test('цепочка: ответы q2 и q3 при q1 = b сняты, порядок остальных прежний', () => {
    const engine = new QuestionnaireEngine(chainPool().questions);
    const answers = [
      answer('q1', 'b'),
      answer('q2', 'x'),
      answer('q3', 'm'),
      answer('q4', 'ok'),
    ];
    expect(engine.retainOnRoute(answers)).toEqual([
      answer('q1', 'b'),
      answer('q4', 'ok'),
    ]);
  });

  test('ветка intensive: ответы base_days и base_time сняты', () => {
    const engine = new QuestionnaireEngine(jumpQuestions());
    const answers = [
      ...intensiveAnswers,
      answer('base_days', 'mon'),
      answer('base_time', '9_11'),
    ];
    expect(engine.retainOnRoute(answers)).toEqual(intensiveAnswers);
  });

  test('все ответы на маршруте — список без изменений', () => {
    const engine = new QuestionnaireEngine(jumpQuestions());
    const answers = [...baseAnswers, answer('base_days', 'mon')];
    expect(engine.retainOnRoute(answers)).toEqual(answers);
  });
});

describe('QuestionnaireEngine.getPrevious — предыдущий на маршруте', () => {
  test('у первого вопроса — null', () => {
    const engine = new QuestionnaireEngine(jumpQuestions());
    expect(engine.getPrevious('how_found', [])).toBeNull();
  });

  test('безусловный вопрос — предыдущий по пулу', () => {
    const engine = new QuestionnaireEngine(jumpQuestions());
    expect(engine.getPrevious('language', baseAnswers)?.questionCode).toBe(
      'experience',
    );
  });

  test('условный вопрос — предыдущий на маршруте, а не в пуле', () => {
    const engine = new QuestionnaireEngine(jumpQuestions());
    expect(engine.getPrevious('goal_text', baseAnswers)?.questionCode).toBe(
      'base_time',
    );
    expect(
      engine.getPrevious('goal_text', intensiveAnswers)?.questionCode,
    ).toBe('intensive_time');
  });

  test('цепочка при q1 = b: перед q4 — q1, пропущенные q2 и q3 не в счёт', () => {
    const engine = new QuestionnaireEngine(chainPool().questions);
    expect(engine.getPrevious('q4', [answer('q1', 'b')])?.questionCode).toBe(
      'q1',
    );
  });
});
