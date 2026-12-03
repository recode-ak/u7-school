import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { STUDENT_GROUP_KEY } from '../../student-group.const';
import { StreamArDef } from '../stream.ar';

/**
 * Куда отправить сообщение о завершении потока — query получателей
 * уведомления в место (D-UI-143, Ф6, В9). Вход — `streamId` из события
 * `completed`; вызывается без субъекта, состояние читает само. Выход — массив
 * объектов: так его читают `recipients.from: 'place'` в `dmg-ui`. Темы нет —
 * пусто, и сообщение не уходит: в общую ленту писать нельзя.
 *
 * `allowAll`: ответ не зависит от субъекта, вызывающий — только система.
 */
export const ListStreamTopicPlacesUcDef = UseCaseDef.define({
  name: 'listStreamTopicPlaces',
  label: 'Место сообщения о завершении потока',
  description:
    'Тема потока как место сообщения о его завершении: группа студентов школы и ссылка на тему; темы нет — пусто.',
  type: 'query',
  aggregate: StreamArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({ streamId: F.uuid('потока') }),
  output: v.pipe(
    v.array(
      v.object({
        community: v.pipe(
          v.literal(STUDENT_GROUP_KEY),
          v.description('Ключ сообщества группы студентов школы'),
        ),
        topic: F.string('Ссылка на тему потока'),
      }),
    ),
    v.description(
      'Тема жива — одно место сообщения; темы нет — пусто, сообщение не уходит',
    ),
  ),
  errors: [],
});
