import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StudentArDef } from '../student.ar';
import { StudentErrors } from '../student.errors';

/**
 * Дни без активности студента — для экрана «Кандидат на снятие»: то же
 * вычисление, что у Job бездействия (`inactiveDays`), на момент запроса.
 * Запись ищется по `studentId` и должна относиться к потоку `streamId` —
 * иначе `NOT_FOUND` (параметры адреса экрана не доверенные).
 */
export const GetStudentInactivityUcDef = UseCaseDef.define({
  name: 'getStudentInactivity',
  label: 'Дни без активности студента',
  description:
    'Запись студента и число полных дней без активности. Метрика студента публична (решение Нурболата 2026-11-28).',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['user'],
  policy: allowAll,
  visible: true,
  input: v.object({
    streamId: F.uuid('потока'),
    studentId: F.uuid('записи студента'),
  }),
  output: v.object({
    studentId: F.uuid('записи студента'),
    userId: F.uuid('пользователя'),
    inProgress: F.boolean('студент учится сейчас'),
    inactiveDays: F.int('полных дней без активности'),
  }),
  errors: [StudentErrors.NOT_FOUND],
});
