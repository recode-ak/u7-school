import { QuestionnaireClosedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** «Анкета закрыта» по простою: желание не записано; с курсом — ещё как начать заново. */
export const QuestionnaireClosedView = NotificationPresenter.for(
  QuestionnaireClosedNotificationDef,
  ({ course }) =>
    course === undefined
      ? 'Анкета закрыта из-за долгого перерыва, желание не записано.'
      : `Анкета по курсу «${course}» закрыта из-за долгого перерыва, желание не записано. Захочешь — нажми «Хочу» в карточке курса.`,
);
