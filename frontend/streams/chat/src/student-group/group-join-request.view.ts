import { GroupJoinRequestNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { GroupPerson } from './group-person';

/**
 * «Заявка в группу студентов» организаторам: имя и ник подавшего из профиля,
 * второй строкой — что решение за организатором. Профиля нет — только факт
 * заявки. Ника нет — без скобок. Ссылка на экран заявки — не текст, её ставит код.
 */
export const GroupJoinRequestView = NotificationPresenter.for(
  GroupJoinRequestNotificationDef,
  ({ name, nick }) => {
    const who = GroupPerson.label(name, nick);
    return [
      `🙋 Заявка в группу студентов${who === '' ? '' : `: ${who}`}.`,
      'Основания войти нет — нужно решение.',
    ].join('\n');
  },
);
