import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { STUDENT_GROUP_KEY } from '../../student-group.const';
import { StreamArDef } from '../stream.ar';

/**
 * Место сообщения о завершении потока (D-UI-143, Ф6, В9): query получателей
 * для `recipients.from: 'place'` — массив объектов. Темы нет — пусто, в общую
 * ленту писать нельзя. `allowAll`: вызывает только система.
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
        topic: F.sensitive(F.string('Ссылка на тему потока')),
      }),
    ),
    v.description(
      'Тема жива — одно место сообщения; темы нет — пусто, сообщение не уходит',
    ),
  ),
  errors: [],
});
