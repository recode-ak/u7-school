import { UiModuleDef } from 'dmg-ui';
import { FillQuestionnaireStoryDef } from './fill-questionnaire/fill-questionnaire.story';
import { QuestionnaireScreenDef } from './fill-questionnaire/questionnaire.screen';
import { QuestionnaireClosedNotificationDef } from './fill-questionnaire/questionnaire-closed.notification';
import { QuestionnaireContinueNotificationDef } from './fill-questionnaire/questionnaire-continue.notification';
import { QuestionnaireInvitedNotificationDef } from './fill-questionnaire/questionnaire-invited.notification';
import { QuestionnaireWarningNotificationDef } from './fill-questionnaire/questionnaire-warning.notification';
// gen:imports

/** UI-модуль `questionnaire`: его экраны, сторис и уведомления. */
export const QuestionnaireUiModuleDef = UiModuleDef.define({
  name: 'questionnaire',
  label: 'Анкета',
  description: 'Анкета респондента: приглашение, вопросы, итог, напоминания.',
  screens: [
    QuestionnaireScreenDef,
    // gen:screens
  ],
  stories: [
    FillQuestionnaireStoryDef,
    // gen:stories
  ],
  notifications: [
    QuestionnaireContinueNotificationDef,
    QuestionnaireWarningNotificationDef,
    QuestionnaireClosedNotificationDef,
    QuestionnaireInvitedNotificationDef,
    // gen:notifications
  ],
});
