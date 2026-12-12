import { EnrollmentApprovedNotificationDef } from '@o-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { EnrolledButtonsText } from '../shared/enrolled-buttons-text';

/**
 * «Заявка принята» студенту: ментор принял, можно начинать; ниже — строка на
 * кнопку («Войти в группу» — только при ссылке, «Моя учёба»).
 */
export const EnrollmentApprovedView = NotificationPresenter.for(
  EnrollmentApprovedNotificationDef,
  ({ streamTitle, inviteUrl }) =>
    `✅ Ментор принял тебя в поток «${streamTitle}» — можно начинать.\n\n${EnrolledButtonsText.lines(inviteUrl !== undefined, 'первый шаг и программа модуля')}`,
);
