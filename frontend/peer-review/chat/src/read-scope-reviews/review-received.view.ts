import { ReviewReceivedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** Кем автор приходится адресату — в тексте уведомления. */
const RELATION_LABELS = {
  classmate: 'твой соученик',
  student: 'твой студент',
  mentor: 'твой ментор',
} as const;

/** «Новый отзыв» адресату: автор и роль; без имени — только роль. */
export const ReviewReceivedView = NotificationPresenter.for(
  ReviewReceivedNotificationDef,
  ({ name, relation }) =>
    name === undefined
      ? `✍️ У тебя новый отзыв — его написал ${RELATION_LABELS[relation]}.`
      : `✍️ У тебя новый отзыв — автор ${name}, ${RELATION_LABELS[relation]}.`,
);
