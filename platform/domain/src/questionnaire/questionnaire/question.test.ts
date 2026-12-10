import { describe, expect, test } from 'bun:test';
import * as v from 'valibot';
import { QuestionnairePoolSchema } from './question';

// Пороги длины схемы пула: пустой список вопросов, пустой текст и код вопроса,
// вопрос с выбором без вариантов. Приём валидного пула и обязательность полей —
// разбор платформы.

const choice = {
  question: 'Q1',
  questionCode: 'q1',
  type: 'choice',
  multiple: false,
  answers: [{ answer: 'A', answerCode: 'a' }],
};

describe('QuestionnairePoolSchema — пороги длины', () => {
  test.each([
    { title: 'пустой список вопросов', questions: [] },
    {
      title: 'пустой текст вопроса',
      questions: [{ ...choice, question: '' }],
    },
    {
      title: 'пустой код вопроса',
      questions: [{ ...choice, questionCode: '' }],
    },
    {
      title: 'вопрос с выбором без вариантов ответа',
      questions: [{ ...choice, answers: [] }],
    },
  ])('$title — отклоняется', ({ questions }) => {
    expect(v.safeParse(QuestionnairePoolSchema, { questions }).success).toBe(
      false,
    );
  });
});
