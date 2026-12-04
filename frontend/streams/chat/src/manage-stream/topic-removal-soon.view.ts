import { TopicRemovalSoonNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { DayText } from '../shared/day-text';

/**
 * Напоминание выпускнику за двое суток до удаления темы: заголовок, день
 * удаления и исключение (дня нет — «скоро») и что выбрать, чтобы остаться и
 * получить приглашение: «дальше» только при итоге «Пройден». Кнопка
 * «Что дальше?» — ссылка кода, не текст.
 */
export const TopicRemovalSoonView = NotificationPresenter.for(
  TopicRemovalSoonNotificationDef,
  ({ streamTitle, topicRemovalDay, canChooseNext }) => {
    const when =
      topicRemovalDay === undefined
        ? 'скоро удалится'
        : `удалится ${DayText.format(topicRemovalDay)}`;
    const choice = canChooseNext
      ? 'выбери «Хочу учиться дальше» или «Хочу повторить».'
      : 'выбери «Хочу повторить» — «дальше» доступно только при итоге «Пройден».';
    return [
      TopicRemovalSoonNotificationDef.label,
      `Тема потока «${streamTitle}» ${when}, и бот исключит тебя из группы студентов.`,
      `Чтобы остаться и получить приглашение на следующий поток, ${choice}`,
    ].join('\n\n');
  },
);
