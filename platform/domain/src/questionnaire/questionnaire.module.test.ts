import { describe, expect, it } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import {
  AbandonUcDef,
  AnswerUcDef,
  DeclineInviteUcDef,
  GetQuestionnairesByUserUcDef,
  GetQuestionnaireUcDef,
  GetRespondentViewUcDef,
  QuestionnaireModuleDef,
  SendLikertInviteUcDef,
  StartByInviteUcDef,
  StartQuestionnaireUcDef,
} from './contract';

const UC = [
  'startQuestionnaire',
  'sendLikertInvite',
  'startByInvite',
  'declineInvite',
  'answer',
  'abandon',
  'getQuestionnaire',
  'getRespondentView',
  'getQuestionnairesByUser',
];

describe('QuestionnaireModuleDef — состав', () => {
  it('состав: зависит от user, 9 UC, один Job, ER нет', () => {
    const def = normalize(QuestionnaireModuleDef);
    expect(def).toMatchObject({
      dependsOn: ['user'],
      reactions: [],
      jobs: ['sweepAbandonedQuestionnaires'],
    });
    expect([...def.useCases].sort()).toEqual([...UC].sort());
  });

  it('видимые экранам UC — ровно ответ, отказ, чтение вида, списка и приглашения', () => {
    const visible = [
      AnswerUcDef,
      AbandonUcDef,
      DeclineInviteUcDef,
      StartByInviteUcDef,
      GetRespondentViewUcDef,
      GetQuestionnairesByUserUcDef,
    ];
    const hidden = [
      StartQuestionnaireUcDef,
      SendLikertInviteUcDef,
      GetQuestionnaireUcDef,
    ];
    expect(visible.map((uc) => uc.visible)).toEqual(visible.map(() => true));
    expect(hidden.map((uc) => uc.visible === true)).toEqual(
      hidden.map(() => false),
    );
  });
});
