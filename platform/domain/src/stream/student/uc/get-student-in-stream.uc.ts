import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StudentArDef, StudentView } from '../student.ar';

/**
 * Своя запись пользователя в потоке — для карточки (`canChooseNext`) и экрана
 * «Что дальше?». Запись выбирает `OwnStudentDqs` (самая новая по `enrolledAt`);
 * записи нет — пустой ответ, не ошибка. `allowAll`: спрашивают только про себя,
 * id записи во входе нет.
 */
export const GetStudentInStreamUcDef = UseCaseDef.define({
  name: 'getStudentInStream',
  label: 'Запись студента в потоке',
  description:
    'Запись вызывающего в потоке с исходом и выбором «что дальше»; записи нет — пусто.',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  input: v.object({ streamId: F.uuid('потока') }),
  output: v.object({
    student: v.pipe(
      v.optional(StudentView),
      v.description('Запись вызывающего в потоке'),
    ),
  }),
  errors: [],
});
