import { describe, expect, test } from 'bun:test';
import { QuestionnaireScreenDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import {
  COURSE_TITLE,
  payloadOf,
  QUESTIONNAIRE_ID,
  RespondentViews,
  readsOf,
} from '../questionnaire-world.test-kit';
import { QuestionnaireWarningNotificationCode } from './questionnaire-warning.ncode';

// Код уведомления «анкета скоро закроется»: данные те же, что у «продолжим»
// (оставшиеся вопросы и курс), ссылка — экран анкеты. Общая разборка данных
// проверена у `questionnaireContinue`; здесь — то, что у предупреждения свой
// код и своё событие.

const code = new QuestionnaireWarningNotificationCode();

describe('questionnaireWarning — данные', () => {
  test('вопрос 2 из 3 и курс владельца: осталось 2, название курса', async () => {
    const stub = readsOf(RespondentViews.multiple());

    const result = await code.load({ payload: payloadOf(), read: stub.read });

    expect(result).toStrictEqual(ok({ remaining: 2, course: COURSE_TITLE }));
  });
});

describe('questionnaireWarning — ссылка', () => {
  test('экран анкеты по id из payload', () => {
    expect(code.links({ remaining: 2 }, payloadOf())).toEqual([
      QuestionnaireScreenDef.at({ questionnaireId: QUESTIONNAIRE_ID }),
    ]);
  });
});
