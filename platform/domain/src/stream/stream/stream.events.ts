import { EventDef, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * События потока. `stream.completed` не переносится: подписчиков не было.
 */
export const StreamEvents = EventDef.define('stream.stream', {
  created: {
    label: 'Поток создан',
    description:
      'Поток создан сразу в наборе: создание и открытие набора — один факт.',
    payload: v.object({
      streamId: F.uuid('потока'),
      moduleId: F.uuid('модуля потока'),
    }),
  },
  contentSynced: {
    label: 'Контент потока обновлён',
    description:
      'Снимок контента потока заменён текущей версией модуля (F-80); студенческих событий нет.',
    payload: v.object({
      streamId: F.uuid('потока'),
      moduleId: F.uuid('модуля потока'),
      stepsBefore: F.int('число шагов в прежнем снимке'),
      stepsAfter: F.int('число шагов в новом снимке'),
    }),
  },
  outsiderJoinedGroup: {
    label: 'В группу студентов вступил посторонний',
    description:
      'В группу студентов школы вступил участник, который не числится студентом ни одного идущего потока; публикуется потоком, чтобы получателем был его ментор. Временно на потоке — до модуля школы (п. 12а).',
    payload: v.object({
      streamId: F.uuid('потока'),
      userId: v.pipe(
        v.optional(F.uuid('пользователя')),
        v.description('Вступивший; нет — профиль не заведён'),
      ),
    }),
  },
});
