import { QuestionnaireContinueNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** «Продолжим анкету»: сколько вопросов осталось, по какому курсу; кнопка-ссылка — из `links`. */
export const QuestionnaireContinueView = NotificationPresenter.for(
  QuestionnaireContinueNotificationDef,
  ({ remaining, course }) =>
    course === undefined
      ? `⏳ Ты начал анкету — осталось вопросов: ${remaining}. Продолжим?`
      : `⏳ Ты начал анкету по курсу «${course}» — осталось вопросов: ${remaining}. Продолжим?`,
);
