import {
  QuestionnaireClosedNotificationDef,
  QuestionnaireContinueNotificationDef,
  QuestionnaireInvitedNotificationDef,
  QuestionnaireScreenDef,
  QuestionnaireUiModuleDef,
  QuestionnaireWarningNotificationDef,
} from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
// gen:imports

/** Реестр кода модуля `questionnaire`. */
export const questionnaireCodes = (): CodeLoaders =>
  CodeLoaders.of(QuestionnaireUiModuleDef, [
    CodeLoader.screen(
      QuestionnaireScreenDef,
      async () =>
        new (
          await import('./fill-questionnaire/questionnaire.scode')
        ).QuestionnaireScreenCode(),
    ),
    CodeLoader.notification(
      QuestionnaireContinueNotificationDef,
      async () =>
        new (
          await import('./fill-questionnaire/questionnaire-continue.ncode')
        ).QuestionnaireContinueNotificationCode(),
    ),
    CodeLoader.notification(
      QuestionnaireWarningNotificationDef,
      async () =>
        new (
          await import('./fill-questionnaire/questionnaire-warning.ncode')
        ).QuestionnaireWarningNotificationCode(),
    ),
    CodeLoader.notification(
      QuestionnaireClosedNotificationDef,
      async () =>
        new (
          await import('./fill-questionnaire/questionnaire-closed.ncode')
        ).QuestionnaireClosedNotificationCode(),
    ),
    CodeLoader.notification(
      QuestionnaireInvitedNotificationDef,
      async () =>
        new (
          await import('./fill-questionnaire/questionnaire-invited.ncode')
        ).QuestionnaireInvitedNotificationCode(),
    ),
    // gen:codes
  ]);
