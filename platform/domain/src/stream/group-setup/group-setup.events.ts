import { EventDef, F } from 'dmg-core';
import * as v from 'valibot';
import { GroupSetupProblemVo } from './group-setup.state';

/**
 * События настройки группы студентов: `problemsFound` — проверка нашла, что
 * поправить в настройках группы. Публикуется при каждой проверке с проблемами:
 * организаторам — напоминание, пока группу не поправят.
 */
export const GroupSetupEvents = EventDef.define('stream.group-setup', {
  problemsFound: {
    label: 'Группу студентов нужно настроить',
    description:
      'Проверка группы студентов нашла проблемы настройки: нет тем или история скрыта от новых участников.',
    payload: v.object({
      setupId: F.uuid('настройки группы'),
      problems: v.pipe(
        v.array(GroupSetupProblemVo),
        v.minLength(1),
        v.description('Что поправить в настройках группы'),
      ),
    }),
  },
});
