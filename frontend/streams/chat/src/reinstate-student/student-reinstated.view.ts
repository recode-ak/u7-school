import { StudentReinstatedNotificationDef } from '@o-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Возвращён в поток» студенту: ментор вернул, прогресс сохранён. Числа — из
 * данных, домен их считал. Ссылка в группу — кнопкой «Войти в группу»;
 * группа и «Моя учёба» — ещё и на экране по ссылке.
 */
export const StudentReinstatedView = NotificationPresenter.for(
  StudentReinstatedNotificationDef,
  ({ streamTitle, progress, inviteUrl }) =>
    [
      `↩️ Ментор вернул тебя в поток «${streamTitle}».`,
      progress === undefined
        ? undefined
        : `Прогресс сохранён: пройдено ${progress.completed} из ${progress.total} шагов.`,
      `Группа и учёба — по ${inviteUrl === undefined ? 'кнопке' : 'кнопкам'}.`,
    ]
      .filter((part) => part !== undefined)
      .join(' '),
);
