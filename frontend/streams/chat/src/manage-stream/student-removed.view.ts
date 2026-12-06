import { StudentRemovedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * Сообщение студенту о снятии с учёбы: снял ментор — называет поток и зовёт
 * написать ментору, если это ошибка; за бездействие — причина и сохранённый
 * прогресс. Кнопок нет — ссылка ведёт на карточку потока.
 */
export const StudentRemovedView = NotificationPresenter.for(
  StudentRemovedNotificationDef,
  ({ streamTitle, byMentor }) =>
    byMentor
      ? `🚫 Ментор снял тебя с учёбы в потоке «${streamTitle}». Если это ошибка — напиши ментору.`
      : `Ты снят с учёбы с потока «${streamTitle}» за бездействие и исключён из группы студентов. Прогресс сохранён — если захочешь вернуться, напиши ментору потока.`,
);
