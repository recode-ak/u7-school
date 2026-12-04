import { StreamCompletedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { DayText } from '../shared/day-text';

/**
 * Личное «Поток завершён» выпускнику: заголовок, итог по дню удаления темы
 * (есть — дата и исключение; нет — «до пересмотра выпускников») и строка о
 * пути к выбору без кнопки: «Что дальше?» — на карточке потока. Исход и выбор
 * приходят отдельным сообщением, приглашения здесь нет (Д-4).
 */
export const StreamCompletedView = NotificationPresenter.for(
  StreamCompletedNotificationDef,
  ({ streamTitle, topicRemovalDay }) => {
    const outcome =
      topicRemovalDay === undefined
        ? 'Темы потока в группе нет — в группе студентов ты останешься до пересмотра выпускников.'
        : `${DayText.format(topicRemovalDay)} тема потока удалится, и бот исключит тебя из группы студентов.`;
    return [
      StreamCompletedNotificationDef.label,
      `Поток «${streamTitle}» завершён. ${outcome}`,
      'Решить, что дальше, можно кнопкой «🤔 Что дальше?» на карточке потока.',
    ].join('\n\n');
  },
);
