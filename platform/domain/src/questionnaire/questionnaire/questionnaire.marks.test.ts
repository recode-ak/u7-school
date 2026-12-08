import { describe, expect, test } from 'bun:test';
import { SensitiveMask, toJsonSchema } from 'dmg-core';
import { QuestionnaireEvents } from './questionnaire.events';
import { QuestionnaireState } from './questionnaire.state';
import { AnswerUcDef } from './uc/answer.uc';
import { GetRespondentViewUcDef } from './uc/get-respondent-view.uc';
import { SendLikertInviteUcDef } from './uc/send-likert-invite.uc';
import { StartQuestionnaireUcDef } from './uc/start-questionnaire.uc';

// Принцип открытых данных (D-124 dmg-core): ответы и ownerInfo открыты в
// логах; поэлементная маска ответов — отдельный срез (Ф5).
const mask = new SensitiveMask();

describe('questionnaire: ответы и ownerInfo без метки F.sensitive', () => {
  test.each([
    {
      place: 'state: answers',
      schema: QuestionnaireState,
      path: 'answers',
    },
    {
      place: 'state: ownerInfo',
      schema: QuestionnaireState,
      path: 'ownerInfo',
    },
    {
      place: 'startQuestionnaire: вход ownerInfo',
      schema: StartQuestionnaireUcDef.input,
      path: 'ownerInfo',
    },
    {
      place: 'sendLikertInvite: вход ownerInfo',
      schema: SendLikertInviteUcDef.input,
      path: 'ownerInfo',
    },
    { place: 'answer: вход answer', schema: AnswerUcDef.input, path: 'answer' },
    {
      place: 'getRespondentView: выход question.answer',
      schema: GetRespondentViewUcDef.output,
      path: 'question.answer',
    },
  ])('$place', ({ schema, path }) => {
    expect(mask.isSensitive(schema, path)).toBe(false);
  });

  test.each(Object.entries(QuestionnaireEvents))(
    'событие %s: payload.ownerInfo не помечен',
    (_name, event) => {
      expect(mask.isSensitive(event.payload, 'ownerInfo')).toBe(false);
    },
  );
});

describe('questionnaire: служебные поля F.service', () => {
  type Node = Record<string, unknown>;
  // Состояние — union по статусу: поле есть в части ветвей, во всех — служебное.
  const branches = (
    toJsonSchema(QuestionnaireState) as { oneOf: { properties: Node }[] }
  ).oneOf;

  test.each(['warnedAt', 'continueInvitedAt'])(
    'state: %s — service во всех ветвях, где оно есть',
    (field) => {
      const nodes = branches
        .map((b) => b.properties[field] as Node | undefined)
        .filter((n): n is Node => n !== undefined);
      expect(nodes.length).toBeGreaterThan(0);
      for (const node of nodes) expect(node.service).toBe(true);
    },
  );
});
