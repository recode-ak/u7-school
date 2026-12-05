import { SessionTimedOutNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { SessionTexts } from '../shared/session-texts';

/**
 * «⏹ Занятие закрыто» студенту: таймер занятия, итог и окно возврата приходят
 * в данных уведомления.
 */
export const SessionTimedOutView = NotificationPresenter.for(
  SessionTimedOutNotificationDef,
  (data) => SessionTexts.timedOut(data),
);
