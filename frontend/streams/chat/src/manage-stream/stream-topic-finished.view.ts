import { StreamTopicFinishedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { TopicRemovalDay } from './topic-removal-day';

/**
 * Сообщение в тему завершённого потока: итог, дата удаления темы и кто
 * останется, куда идти за выбором. Видит вся группа, поэтому без ссылок и
 * имён; выпускнику выбор задают лично.
 */
export const StreamTopicFinishedView = NotificationPresenter.for(
  StreamTopicFinishedNotificationDef,
  ({ streamTitle, topicRemovalDay }) =>
    [
      `🏁 Поток «${streamTitle}» завершён.`,
      `${TopicRemovalDay.format(topicRemovalDay)} тема потока удалится. Остаться в группе после этого смогут те, кто выбрал «учиться дальше» или «повторить».`,
      'Выбрать можно в боте: вопрос «Что дальше?» бот задаёт лично.',
    ].join('\n\n'),
);
