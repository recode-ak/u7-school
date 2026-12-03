import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamArDef } from '../stream.ar';

/**
 * Кому личное сообщение о завершении потока (Ф6, П-4): выпускники, у которых
 * после удаления темы не останется основания остаться, с живой темой и без
 * неё (Р-20). Ветки оснований — `StreamTopicLeaversDqs`. `allowAll`:
 * вызывает только система.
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
