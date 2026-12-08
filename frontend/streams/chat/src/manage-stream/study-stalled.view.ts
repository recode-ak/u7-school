import { StudyStalledNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { InactivityTexts } from './inactivity-texts';

/**
 * «⏳ Учёба стоит» студенту: сколько дней он не занимается в потоке и что при
 * бездействии ментор может его снять. Кнопок нет — путь ухода на карточке
 * потока, куда ведёт ссылка (D-OS-8).
 */
export const StudyStalledView = NotificationPresenter.for(
  StudyStalledNotificationDef,
  ({ days, streamTitle }) =>
    [
      '⏳ Учёба стоит',
      '',
      `Ты не занимаешься в потоке «${streamTitle}» уже ${InactivityTexts.days(days)}.`,
      '',
      'Если бездействие продлится больше недели, ментор может снять тебя с учёбы за бездействие.',
    ].join('\n'),
);
