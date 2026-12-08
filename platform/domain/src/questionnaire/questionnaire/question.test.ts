import { describe, expect, test } from 'bun:test';
import * as v from 'valibot';
import { LikertQuestionPoolSchema } from './likert/likert-question';
import type { QuestionnairePool } from './question';
import { QuestionnairePoolSchema } from './question';

const minimal: QuestionnairePool = {
  questions: [
    {
      question: 'Q1',
      questionCode: 'q1',
      type: 'choice',
      multiple: false,
      answers: [{ answer: 'A', answerCode: 'a' }],
    },
  ],
};

type Row = { title: string; value: unknown; valid?: boolean };

describe('QuestionnairePool', () => {
  test.each<Row>([
    {
      title: 'принимает пул с минимальными полями',
      value: minimal,
      valid: true,
    },
    {
      title: 'принимает пул со всеми необязательными текстами',
      value: {
        inviteText: 'Приглашаем пройти опрос',
        whyText: 'Это поможет улучшить метрики',
        completionText: 'Спасибо за ответы!',
        questions: minimal.questions,
      },
      valid: true,
    },
    {
      title: 'отклоняет пул без questions',
      value: { inviteText: 'Test' },
    },
    { title: 'отклоняет пустой questions', value: { questions: [] } },
    {
      title: 'отклоняет битый вопрос в пуле',
      value: {
        questions: [
          {
            question: '',
            questionCode: '',
            type: 'choice',
            multiple: false,
            answers: [],
          },
        ],
      },
    },
  ])('$title', ({ value, valid = false }) => {
    expect(v.safeParse(QuestionnairePoolSchema, value).success).toBe(valid);
  });
});

describe('флаг sensitive вопроса пула', () => {
  const choice = { ...minimal.questions[0], sensitive: true };
  const text = {
    question: 'Расскажи',
    questionCode: 'q2',
    type: 'text',
    sensitive: true,
  };
  const likert = {
    questionCode: 'm1',
    question: 'Пишет код чисто',
    sensitive: true,
    likertMapping: {
      category: 'professional_skills',
      subcategory: 'work_quality',
      weight: 1,
    },
  };

  test.each([
    { title: 'choice', schema: QuestionnairePoolSchema, question: choice },
    { title: 'text', schema: QuestionnairePoolSchema, question: text },
    { title: 'likert', schema: LikertQuestionPoolSchema, question: likert },
  ])(
    '$title: флаг принят и остался в разобранном пуле',
    ({ schema, question }) => {
      const res = v.safeParse(schema, { questions: [question] });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.output.questions[0]).toHaveProperty('sensitive', true);
      }
    },
  );

  test('флаг не булев — пул отвергнут', () => {
    const bad = { ...choice, sensitive: 'yes' };
    expect(
      v.safeParse(QuestionnairePoolSchema, { questions: [bad] }).success,
    ).toBe(false);
  });

  test('без флага ключ в разобранном пуле не появляется', () => {
    const res = v.safeParse(QuestionnairePoolSchema, minimal);
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.output.questions[0]).not.toHaveProperty('sensitive');
    }
  });
});
