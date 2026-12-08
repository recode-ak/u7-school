import { StudentReinstatedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Возвращён в поток» студенту: ментор вернул, прогресс сохранён. Числа — из
 * данных, домен их считал. Группа и «Моя учёба» — на экране по ссылке.
 */
export const StudentReinstatedView = NotificationPresenter.for(
  StudentReinstatedNotificationDef,
  ({ streamTitle, progress }) =>
    [
      `↩️ Ментор вернул тебя в поток «${streamTitle}».`,
      progress === undefined
        ? undefined
        : `Прогресс сохранён: пройдено ${progress.completed} из ${progress.total} шагов.`,
      'Группа и учёба — по кнопке.',
    ]
      .filter((part) => part !== undefined)
      .join(' '),
);
