import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StudentArDef, StudentView } from '../student.ar';
import { StudentErrors } from '../student.errors';
import { StudentPolicy } from '../student.policy';

/**
 * Запись студента пользователя: сначала живая (учится или зачислен), иначе
 * первая с исходом. Читает её сам пользователь или администратор
 * (`canReadActive`): чужую запись по `userId` не отдать.
 */
export const GetStudentByUserUcDef = UseCaseDef.define({
  name: 'getStudentByUser',
  label: 'Запись студента пользователя',
  description:
    'Живая запись студента пользователя, а если её нет — первая запись с исходом.',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['user'],
  policy: StudentPolicy.rules.canReadActive,
  input: v.object({ userId: F.uuid('пользователя') }),
  output: StudentView,
  errors: [StudentErrors.NOT_FOUND],
});
