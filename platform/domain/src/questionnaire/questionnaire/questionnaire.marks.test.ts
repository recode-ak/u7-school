import { describe, expect, test } from 'bun:test';
import { SensitiveMask, toJsonSchema } from 'dmg-core';
import { QuestionnaireEvents } from './questionnaire.events';
import { AnswerVo, QuestionnaireState } from './questionnaire.state';
import { AnswerUcDef } from './uc/answer.uc';
import { GetRespondentViewUcDef } from './uc/get-respondent-view.uc';
import { SendLikertInviteUcDef } from './uc/send-likert-invite.uc';
import { StartQuestionnaireUcDef } from './uc/start-questionnaire.uc';

// Принцип открытых данных (D-124 dmg-core): ownerInfo открыт в логах; ответ
// скрыт только у вопроса с флагом `sensitive` (закрытая ветка `AnswerVo`).
const mask = new SensitiveMask();

describe('questionnaire: ownerInfo и входы без метки F.sensitive', () => {
  test.each([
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

describe('questionnaire: ответ — variant по флагу sensitive', () => {
  type Node = {
    properties: Record<string, Node & { const?: unknown; sensitive?: true }>;
    oneOf?: Node[];
  };
  // Состояние — union по kind; ответы — union по sensitive в items массива.
  const answerBranches = (): Node[] => {
    const states = (toJsonSchema(QuestionnaireState) as { oneOf: Node[] })
      .oneOf;
    return states.flatMap((s) => {
      const items = s.properties.answers as unknown as { items: Node };
      return items.items.oneOf ?? [];
    });
  };
  const closed = () =>
    answerBranches().filter((b) => b.properties.sensitive?.const === true);
  const open = () =>
    answerBranches().filter((b) => b.properties.sensitive?.const !== true);

  test('есть закрытая ветка (const: true) в обеих kind', () => {
    expect(closed()).toHaveLength(2);
  });

  test('закрытая ветка: answerCode и answerText помечены sensitive', () => {
    expect(closed()).toHaveLength(2);
    for (const branch of closed()) {
      expect(branch.properties.answerCode?.sensitive).toBe(true);
      expect(branch.properties.answerText?.sensitive).toBe(true);
    }
  });

  test('закрытая ветка: questionCode, answeredAt и сам флаг открыты', () => {
    expect(closed()).toHaveLength(2);
    for (const branch of closed()) {
      expect(branch.properties.questionCode?.sensitive).toBeUndefined();
      expect(branch.properties.answeredAt?.sensitive).toBeUndefined();
      expect(branch.properties.sensitive?.sensitive).toBeUndefined();
    }
  });

  test('открытая ветка (const: false): меток нет', () => {
    expect(open()).toHaveLength(2);
    for (const branch of open()) {
      for (const node of Object.values(branch.properties)) {
        expect(node.sensitive).toBeUndefined();
      }
    }
  });

  test('маска ответа с флагом: answerCode и answerText — [redacted], остальное как есть', () => {
    const answer = {
      questionCode: 'q1',
      answerCode: 'other',
      answerText: 'личный текст',
      answeredAt: 1_000,
      sensitive: true as const,
    };
    expect(mask.apply(AnswerVo, answer)).toEqual({
      questionCode: 'q1',
      answerCode: '[redacted]',
      answerText: '[redacted]',
      answeredAt: 1_000,
      sensitive: true,
    });
  });

  test('маска ответа без флага: копия без изменений', () => {
    const answer = {
      questionCode: 'q1',
      answerCode: 'yes',
      answerText: 'текст',
      answeredAt: 1_000,
    };
    expect(mask.apply(AnswerVo, answer)).toEqual(answer);
  });

  test('маска ответа с sensitive: false: копия без изменений', () => {
    const answer = {
      questionCode: 'q1',
      answerCode: 'yes',
      answeredAt: 1_000,
      sensitive: false as const,
    };
    expect(mask.apply(AnswerVo, answer)).toEqual(answer);
  });
});
