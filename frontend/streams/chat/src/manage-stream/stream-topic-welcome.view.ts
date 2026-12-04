import { StreamTopicWelcomeNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { DayText } from '../shared/day-text';

/**
 * Приветствие в новой теме потока: чья это тема, старт и место, зачем тема.
 * Видит вся группа, поэтому без ссылок-кнопок и имён.
 */
export const StreamTopicWelcomeView = NotificationPresenter.for(
  StreamTopicWelcomeNotificationDef,
  ({ streamTitle, startDay, startTime, venue }) =>
    [
      `👋 Это тема потока «${streamTitle}».`,
      [
        `📅 Старт: ${DayText.format(startDay)} в ${startTime}`,
        ...(venue === undefined ? [] : [`📍 Место: ${venue}`]),
      ].join('\n'),
      'Здесь — объявления ментора и общение потока. Уроки и задания — в боте.',
    ].join('\n\n'),
);
