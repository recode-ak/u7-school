import { StudentGroupOutsiderNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { GroupPerson } from './group-person';

/**
 * «Участник без основания» организаторам: имя и ник вошедшего из профиля,
 * второй строкой — что оснований остаться нет. Профиля нет — только факт
 * входа. Ника нет — без скобок. Ссылка на список — не текст, её ставит код.
 */
export const StudentGroupOutsiderView = NotificationPresenter.for(
  StudentGroupOutsiderNotificationDef,
  ({ name, nick }) => {
    const who = GroupPerson.label(name, nick);
    return [
      `⚠️ В группу студентов вошёл участник без основания${who === '' ? '' : `: ${who}`}.`,
      'Оснований остаться в группе нет.',
    ].join('\n');
  },
);
