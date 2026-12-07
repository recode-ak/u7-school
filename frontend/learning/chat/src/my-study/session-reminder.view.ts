import { SessionReminderNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { SessionTexts } from '../shared/session-texts';

/**
 * «⏳ Занятие закроется» студенту: одно представление на оба порога, число
 * минут до автозакрытия приходит в данных уведомления (20 и 10).
 */
export const SessionReminderView = NotificationPresenter.for(
  SessionReminderNotificationDef,
  ({ minutesLeft }) => SessionTexts.reminder(minutesLeft),
);
