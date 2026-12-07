import { describe, expect, test } from 'bun:test';
import { QuestionnaireScreenDef } from '@u7-scl/ui';
import { payloadOf, QUESTIONNAIRE_ID } from '../questionnaire-world.test-kit';
import { QuestionnaireInvitedNotificationCode } from './questionnaire-invited.ncode';

// Код уведомления «тебя приглашают на анкету» (Лайкерт): текст стоит на
// месте, данных нет, ссылка — экран анкеты, где приглашение с «Начать» и
// «Пропустить».

const code = new QuestionnaireInvitedNotificationCode();

describe('questionnaireInvited', () => {
  test('ссылка — экран анкеты по id из payload', () => {
    expect(code.links({}, payloadOf())).toEqual([
      QuestionnaireScreenDef.at({ questionnaireId: QUESTIONNAIRE_ID }),
    ]);
  });
});
