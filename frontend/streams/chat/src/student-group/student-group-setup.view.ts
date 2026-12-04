import { StudentGroupSetupNotificationDef } from '@u7-scl/ui';
import { NotificationPresenter } from 'dmg-ui/chat-ui';

/** Пункт сообщения на проблему настройки группы: что включить и зачем. */
const ADVICE = {
  notForum:
    '• Включи «Темы» в настройках группы — без них у потоков не будет тем.',
  hiddenHistory:
    '• Включи «История чата для новых участников: видна» — иначе новичок не увидит приветствие и прошлые сообщения темы.',
} as const;

/**
 * Организаторам: группу студентов нужно настроить — пункт на проблему и
 * напоминание, что бот повторит, пока не поправят.
 */
export const StudentGroupSetupView = NotificationPresenter.for(
  StudentGroupSetupNotificationDef,
  ({ problems }) =>
    [
      '⚠️ Группу студентов нужно настроить',
      problems.map((problem) => ADVICE[problem]).join('\n'),
      'Бот сам этого сделать не может. Пока не поправишь, напомню при каждом запуске и раз в сутки.',
    ].join('\n\n'),
);
