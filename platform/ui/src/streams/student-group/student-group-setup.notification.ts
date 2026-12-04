import {
  GROUP_SETUP_PROBLEMS,
  GroupSetupEvents,
  ListSchoolOrganizersUcDef,
} from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';

/**
 * Организаторам школы: группу студентов нужно настроить — темы выключены или
 * история скрыта от новых участников. Бот этих настроек не меняет (Bot API не
 * умеет), поэтому сообщение называет, что включить. Приходит при каждой
 * проверке с проблемами (старт бота и раз в сутки), пока группу не поправят.
 * Получатели — `ListSchoolOrganizersUcDef` без входа; данные — из payload.
 */
export const StudentGroupSetupNotificationDef = NotificationDef.define({
  name: 'studentGroupSetup',
  label: 'Группу студентов нужно настроить',
  description:
    'Организаторам школы сообщают, что включить в настройках группы студентов: темы (без них потоки без тем) и историю для новых участников.',
  event: GroupSetupEvents.problemsFound,
  recipients: {
    from: 'query',
    uc: ListSchoolOrganizersUcDef,
    input: {},
    fields: ['userId'],
  },
  reads: [],
  data: v.object({
    problems: v.pipe(
      v.array(v.picklist(GROUP_SETUP_PROBLEMS)),
      v.description('Что включить: notForum — темы, hiddenHistory — историю'),
    ),
  }),
  examples: {
    history: {
      label: 'История скрыта',
      description: 'Группа — форум, но новички не видят прошлых сообщений.',
      data: { problems: ['hiddenHistory'] },
    },
    both: {
      label: 'Не форум и история скрыта',
      description: 'Обе проблемы: темы выключены и история скрыта.',
      data: { problems: ['notForum', 'hiddenHistory'] },
    },
  },
});
