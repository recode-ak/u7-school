import { StudentGroupOutsiderNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Посторонний в группе студентов» ментору: имя и ник вступившего из профиля,
 * второй строкой — почему он посторонний. Профиля нет — только факт
 * вступления. Ника нет — без скобок. Ссылки и кнопок нет.
 */
export const StudentGroupOutsiderView = NotificationPresenter.for(
  StudentGroupOutsiderNotificationDef,
  ({ name, nick }) => {
    const who =
      name === undefined
        ? ''
        : `: ${name}${nick === undefined ? '' : ` (@${nick})`}`;
    return [
      `⚠️ В группу студентов вступил неизвестный участник${who}.`,
      'Он не числится студентом ни одного идущего потока.',
    ].join('\n');
  },
);
