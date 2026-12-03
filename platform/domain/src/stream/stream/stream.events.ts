import { EventDef, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * События потока. `completed` и `topicRemoved` — поводы для внешних эффектов
 * (Ф6): переименование темы и её удаление. Срок и день в них не переносятся:
 * и то и другое читается из состояния потока.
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
  completed: {
    label: 'Поток завершён',
    description:
      'Поток завершён: у каждого студента есть исход. Срок удаления темы и день в событии не переносятся — их читают из состояния потока.',
    payload: v.object({
      streamId: F.uuid('потока'),
    }),
  },
  topicRemoved: {
    label: 'Тема потока удалена',
    description:
      'Тему потока удалил бот по сроку: основания выпускников потока пересматриваются заново.',
    payload: v.object({
      streamId: F.uuid('потока'),
    }),
  },
});
