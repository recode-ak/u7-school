import { QuestionnaireUiModuleDef } from '@u7-scl/ui';
import { ChatViews } from 'dmg-ui/chat-ui';
import { QuestionnaireView } from './fill-questionnaire/questionnaire.view';
import { QuestionnaireClosedView } from './fill-questionnaire/questionnaire-closed.view';
import { QuestionnaireContinueView } from './fill-questionnaire/questionnaire-continue.view';
import { QuestionnaireInvitedView } from './fill-questionnaire/questionnaire-invited.view';
import { QuestionnaireWarningView } from './fill-questionnaire/questionnaire-warning.view';
// gen:imports

/** Представления модуля `questionnaire` в канале `chat`. */
export const questionnaireChatViews = ChatViews.of(QuestionnaireUiModuleDef, [
  QuestionnaireView,
  QuestionnaireContinueView,
  QuestionnaireWarningView,
  QuestionnaireClosedView,
  QuestionnaireInvitedView,
  // gen:views
]);
