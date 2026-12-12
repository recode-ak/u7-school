import { GroupJoinRequestLingeringReminderNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { GroupPerson } from './group-person';

/**
 * «Заявка в группу студентов ждёт 3 дня» организаторам: имя и ник подавшего
 * из профиля, затем абзац о том, что подавшему уже написано и что нужно
 * решение. Профиля нет — первая строка без двоеточия. «3 дня» — литерал:
 * порог живёт в домене (`JOIN_REQUEST_LINGER_MS`), меняя его, менять текст.
 * Ссылка на экран заявки — не текст, её ставит код.
 */
export const GroupJoinRequestLingeringReminderView = NotificationPresenter.for(
  GroupJoinRequestLingeringReminderNotificationDef,
  ({ name, nick }) => {
    const who = GroupPerson.label(name, nick);
    return [
      `⏳ Заявка в группу студентов ждёт 3 дня${who === '' ? '' : `: ${who}`}.`,
      'Подавшему бот написал, что заявка не потерялась и ответ придёт. Основания войти нет — нужно решение.',
    ].join('\n\n');
  },
);
