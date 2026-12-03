import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { ListGroupExclusionsUcDef } from '../../student/uc/list-group-exclusions.uc';
import { StreamArDef } from '../stream.ar';

/**
 * Кого исключить из группы студентов после удаления темы потока — query
 * реакции сообщества `exclude` (Ф6, В8). Вход — `streamId` из события
 * `topicRemoved`; вызывается без субъекта, поэтому проверяет текущее
 * состояние само: тема жива (событие устарело) — пусто. Выход — тот же, что у
 * `ListGroupExclusionsUcDef`: массив объектов, его читают `targets` реакции.
 */
export const ListStreamGroupExclusionsUcDef = UseCaseDef.define({
  name: 'listStreamGroupExclusions',
  label: 'Кого исключить после удаления темы потока',
  description:
    'Кого исключить из группы студентов школы после удаления темы потока: его выпускников, у которых нет другого основания остаться (Р-10); основание есть или тема жива — пусто.',
  type: 'query',
  aggregate: StreamArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({ streamId: F.uuid('потока') }),
  output: ListGroupExclusionsUcDef.output,
  errors: [],
});
