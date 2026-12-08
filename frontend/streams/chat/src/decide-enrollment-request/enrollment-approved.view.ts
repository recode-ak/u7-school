import { EnrollmentApprovedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Заявка принята» студенту: ментор принял, можно начинать. Группа и «Моя
 * учёба» — на экране по ссылке: ссылкой в группу уведомление быть не может.
 */
export const EnrollmentApprovedView = NotificationPresenter.for(
  EnrollmentApprovedNotificationDef,
  ({ streamTitle }) =>
    `✅ Ментор принял тебя в поток «${streamTitle}» — можно начинать. Группа и первый шаг — по кнопке.`,
);
