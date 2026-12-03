import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamArDef } from '../stream.ar';

/**
 * Кому личное сообщение о завершении потока — query получателей уведомления
 * (Ф6, П-4). Вход — `streamId` из события `completed`; вызывается без
 * субъекта. Получатели — выпускники потока, у которых после удаления темы не
 * останется основания остаться; тема при этом может быть и живой: без темы это
 * их вход в «Что дальше?» (Р-20). Ветки оснований — `StreamTopicLeaversDqs`.
 *
 * `allowAll`: ответ не зависит от субъекта, вызывающий — только система.
 */
export const ListTopicWarningRecipientsUcDef = UseCaseDef.define({
  name: 'listTopicWarningRecipients',
  label: 'Кому предупреждение о завершении потока',
  description:
    'Выпускники потока, которые потеряют основание остаться в группе студентов после удаления темы: и при живой теме, и без неё; выбравшие «дальше/повторить» — нет.',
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
          v.description('Выпускник потока без другого основания остаться'),
        ),
      }),
    ),
    v.description('Получатели предупреждения без повторов; некому — пусто'),
  ),
  errors: [],
});
