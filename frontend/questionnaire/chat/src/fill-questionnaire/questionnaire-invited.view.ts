import { QuestionnaireInvitedNotificationDef } from '@o-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** Приглашение на анкету: текст приглашения — на экране, по ссылке из `links`. */
export const QuestionnaireInvitedView = NotificationPresenter.for(
  QuestionnaireInvitedNotificationDef,
  () => '📋 Тебя приглашают пройти короткую анкету.',
);
