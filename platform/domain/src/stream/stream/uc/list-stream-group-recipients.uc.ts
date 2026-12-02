import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamArDef } from '../stream.ar';

/**
 * Получатели групповых уведомлений потока (Р1-6): организаторы школы и ментор
 * потока, без повторов. Выход — массив объектов: так его читают получатели
 * `from: 'query'` в `dmg-ui`. Потока нет — только организаторы.
 *
 * `allowAll`: ответ не зависит от субъекта, вызывающий — только система.
 */
export const ListStreamGroupRecipientsUcDef = UseCaseDef.define({
  name: 'listStreamGroupRecipients',
  label: 'Получатели групповых уведомлений потока',
  description:
    'Организаторы школы и ментор потока — для групповых уведомлений о студентах; потока нет — только организаторы.',
  type: 'query',
  aggregate: StreamArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({ streamId: F.uuid('потока') }),
  output: v.pipe(
    v.array(
      v.object({
        userId: v.pipe(
          F.uuid('получателя'),
          v.description('Организатор школы или ментор потока'),
        ),
      }),
    ),
    v.description(
      'Получатели группового уведомления без повторов; некому — пусто',
    ),
  ),
  errors: [],
});
