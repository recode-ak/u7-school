import { StudentRemovedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Ты снят с учёбы» студенту: поток, причина и сохранённый прогресс. Кнопок
 * нет — ссылка ведёт на карточку потока.
 */
export const StudentRemovedView = NotificationPresenter.for(
  StudentRemovedNotificationDef,
  ({ streamTitle }) =>
    `Ты снят с учёбы с потока «${streamTitle}» за бездействие и исключён из группы студентов. Прогресс сохранён — если захочешь вернуться, напиши ментору потока.`,
);
