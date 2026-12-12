import { EnrollmentApprovedNotificationDef } from '@o-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/**
 * «Заявка принята» студенту: ментор принял, можно начинать. Ссылка в
 * группу — кнопкой «Войти в группу» (адреса в тексте нет); группа и «Моя учёба»
 * — ещё и на экране по ссылке. Нет адреса — текст прежний.
 */
export const EnrollmentApprovedView = NotificationPresenter.for(
  EnrollmentApprovedNotificationDef,
  ({ streamTitle, inviteUrl }) =>
    `✅ Ментор принял тебя в поток «${streamTitle}» — можно начинать. Группа и первый шаг — по ${inviteUrl === undefined ? 'кнопке' : 'кнопкам'}.`,
);
