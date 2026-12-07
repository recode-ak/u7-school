import { QuestionnaireEvents } from '@u7-scl/domain/questionnaire/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { QuestionnaireScreenDef } from './questionnaire.screen';

/** Респондента приглашают на короткую анкету (Лайкерт); ссылка — экран анкеты с «Начать» и «Пропустить». */
export const QuestionnaireInvitedNotificationDef = NotificationDef.define({
  name: 'questionnaireInvited',
  label: 'Приглашение на анкету',
  description:
    'Респонденту пришло приглашение пройти короткую анкету: принять или пропустить.',
  event: QuestionnaireEvents.invited,
  recipients: { from: 'payload', fields: ['respondentId'] },
  reads: [],
  data: v.object({}),
  links: () => [QuestionnaireScreenDef],
  examples: {
    sample: {
      label: 'Приглашение',
      description: 'Короткий текст и ссылка на анкету.',
      data: {},
    },
  },
});
