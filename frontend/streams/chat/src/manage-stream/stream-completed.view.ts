import { StreamCompletedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { TopicRemovalDay } from './topic-removal-day';

/**
 * Личное «Поток завершён» выпускнику: заголовок, итог по дню удаления темы
 * (есть — дата и исключение; нет — «до пересмотра выпускников») и что выбрать,
 * чтобы остаться: «дальше» только у прошедшего модуль. Кнопка «Что дальше?» —
 * ссылка кода, не текст.
 */
export const StreamCompletedView = NotificationPresenter.for(
  StreamCompletedNotificationDef,
  ({ streamTitle, topicRemovalDay, canChooseNext }) => {
    const withTopic = topicRemovalDay !== undefined;
    const outcome = withTopic
      ? `${TopicRemovalDay.format(topicRemovalDay)} тема потока удалится, и бот исключит тебя из группы студентов.`
      : 'Темы потока в группе нет — в группе студентов ты останешься до пересмотра выпускников.';
    const stay = withTopic
      ? 'Чтобы остаться'
      : 'Чтобы остаться и после пересмотра';
    const choice = canChooseNext
      ? 'выбери «Хочу учиться дальше» или «Хочу повторить».'
      : 'выбери «Хочу повторить» — «дальше» доступно после пройденного модуля.';
    return [
      StreamCompletedNotificationDef.label,
      `Поток «${streamTitle}» завершён. ${outcome}`,
      `${stay}, ${choice}`,
    ].join('\n\n');
  },
);
