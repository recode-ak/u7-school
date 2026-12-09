import { describe, expect, test } from 'bun:test';
import { toJsonSchema } from 'dmg-core';
import { QuestionnaireState } from './questionnaire.state';

// Метки, которых нет в снимке `docs/state` (колонка «Метка» показывает только
// `sensitive` у полей state и входа/выхода UC): `F.service` и ветки `variant`
// ответа. Открытость остальных полей — умолчание (D-124 `dmg-core`), не проверяется.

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
  const closed = (): Node[] => {
    const states = (toJsonSchema(QuestionnaireState) as { oneOf: Node[] })
      .oneOf;
    return states
      .flatMap((s) => {
        const items = s.properties.answers as unknown as { items: Node };
        return items.items.oneOf ?? [];
      })
      .filter((b) => b.properties.sensitive?.const === true);
  };

  test('закрытая ветка: answerCode и answerText помечены sensitive', () => {
    expect(closed()).toHaveLength(2);
    for (const branch of closed()) {
      expect(branch.properties.answerCode?.sensitive).toBe(true);
      expect(branch.properties.answerText?.sensitive).toBe(true);
    }
  });
});
