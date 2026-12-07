import { QuestionnaireWarningNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** «Анкета скоро закроется»: без продолжения желание не закрепится; кнопка-ссылка — из `links`. */
export const QuestionnaireWarningView = NotificationPresenter.for(
  QuestionnaireWarningNotificationDef,
  ({ remaining, course }) =>
    course === undefined
      ? `⚠️ Анкета скоро закроется: если не продолжить, желание не закрепится. Осталось вопросов: ${remaining}.`
      : `⚠️ Анкета по курсу «${course}» скоро закроется: если не продолжить, желание не закрепится. Осталось вопросов: ${remaining}.`,
);
