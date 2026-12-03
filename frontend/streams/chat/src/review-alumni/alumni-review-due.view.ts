import { AlumniReviewDueNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Пора пересмотреть выпускников» организаторам: заголовок, число людей без
 * склонения и просьба решить. Имён нет — список живой читает экран. Ссылка на
 * экран — не текст, её ставит код.
 */
export const AlumniReviewDueView = NotificationPresenter.for(
  AlumniReviewDueNotificationDef,
  ({ count }) =>
    [
      '🎓 Пора пересмотреть выпускников',
      `Выпускников на пересмотр: ${count}.`,
      'Реши, кто остаётся в группе студентов.',
    ].join('\n\n'),
);
