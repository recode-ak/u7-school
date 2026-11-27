import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamView } from '../../stream/stream.ar';
import { StudentArDef, StudentView } from '../student.ar';
import { StudentPolicy } from '../student.policy';

/**
 * Живая запись пользователя (учится или зачислен) и её поток — для меню и
 * кнопки «Записаться». Записи нет — пустой ответ, не ошибка. Читает её сам
 * пользователь или администратор (`callers` без `guest`: субъекта у гостя нет).
 */
export const GetActiveStudentUcDef = UseCaseDef.define({
  name: 'getActiveStudent',
  label: 'Живая запись студента',
  description:
    'Первая живая запись студента пользователя и поток этой записи; записи нет — пусто.',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['user'],
  visible: true,
  policy: StudentPolicy.rules.canReadActive,
  input: v.object({ userId: F.uuid('пользователя') }),
  output: v.object({
    student: v.pipe(
      v.optional(StudentView),
      v.description('Живая запись студента'),
    ),
    stream: v.pipe(v.optional(StreamView), v.description('Поток живой записи')),
  }),
  errors: [],
});
