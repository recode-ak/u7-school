import { StudyOutcomeChangedNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';
import { OutcomeWords } from './outcome-words';

/**
 * «🎓 Итог по модулю изменён» студенту: название потока и новый итог теми же
 * словами, что в первом сообщении об итоге. Кнопка «🤔 Что дальше?» — ссылка
 * кода, не текст.
 */
export const StudyOutcomeChangedView = NotificationPresenter.for(
  StudyOutcomeChangedNotificationDef,
  ({ streamTitle, outcome }) =>
    `🎓 Итог по модулю в потоке «${streamTitle}» изменён: ${OutcomeWords.of(outcome)}.`,
);
