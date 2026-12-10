import { describe, expect, it } from 'bun:test';
import * as v from 'valibot';
import { QuestionnaireEvents } from './questionnaire.events';

// `likertScores` в `completed` — число в 1..5 и непустая категория (схема
// `LikertScoreSchema`); состав и поля payload — объявление, снимок `docs/state`.

const ref = {
  questionnaireId: '11111111-1111-4111-8111-111111111111',
  respondentId: '22222222-2222-4222-8222-222222222222',
  kind: 'likert' as const,
  ownerInfo: { kind: 'wish', wishId: 'w-1' },
};
const score = {
  category: 'team_skills',
  subcategory: 'communication',
  score: 4,
};

describe('QuestionnaireEvents.completed', () => {
  const valid = (override: object) =>
    v.safeParse(QuestionnaireEvents.completed.payload, {
      ...ref,
      likertScores: [{ ...score, ...override }],
    }).success;

  it('score вне 1..5 или пустая категория — недопустимы', () => {
    expect(valid({ score: 0.9 })).toBe(false);
    expect(valid({ score: 5.1 })).toBe(false);
    expect(valid({ score: 1 })).toBe(true);
    expect(valid({ score: 5 })).toBe(true);
    expect(valid({ category: '' })).toBe(false);
  });
});
