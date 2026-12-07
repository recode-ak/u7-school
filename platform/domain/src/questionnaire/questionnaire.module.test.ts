import { describe, expect, it } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import { QuestionnaireModuleDef } from './contract';

const UC = [
  'startQuestionnaire',
  'sendLikertInvite',
  'startByInvite',
  'declineInvite',
  'handleAction',
  'answer',
  'abandon',
  'getQuestionnaire',
  'getCurrent',
  'getRespondentView',
  'getQuestionnairesByUser',
];

describe('QuestionnaireModuleDef — состав', () => {
  it('состав: зависит от user, 11 UC, один Job, ER нет', () => {
    const def = normalize(QuestionnaireModuleDef);
    expect(def).toMatchObject({
      dependsOn: ['user'],
      reactions: [],
      jobs: ['sweepAbandonedQuestionnaires'],
    });
    expect([...def.useCases].sort()).toEqual([...UC].sort());
  });
});
