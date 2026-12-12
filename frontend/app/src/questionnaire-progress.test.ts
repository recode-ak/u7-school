import { describe, expect, test } from 'bun:test';
import { QuestionnaireProgress } from './questionnaire-progress';

// Сколько вопросов анкеты осталось: позиция вопроса на маршруте — с 1,
// текущий вопрос ещё не отвечен и входит в остаток.

describe('QuestionnaireProgress.remaining', () => {
  test.each([
    ['первый из 10 — осталось 10', 1, 10],
    ['восьмой из 10 — осталось 3', 8, 3],
    ['последний из 10 — остался 1', 10, 1],
  ])('%s', (_, index, remaining) => {
    expect(QuestionnaireProgress.remaining({ index, total: 10 })).toBe(
      remaining,
    );
  });
});
