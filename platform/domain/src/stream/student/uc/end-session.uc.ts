import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StudentArDef } from '../student.ar';
import { StudentErrors } from '../student.errors';
import { StudentEvents } from '../student.events';
import { StudentPolicy } from '../student.policy';
import { SessionSummaryVo } from '../student.types';

/**
 * «Закончить занятие»: живое занятие закрывает сам студент. Итог (минуты,
 * шаги) и событие `sessionClosed` даёт `StudentAr.endSession`.
 */
export const EndSessionUcDef = UseCaseDef.define({
  name: 'endSession',
  label: 'Закончить занятие',
  description:
    'Закрывает занятие студента и возвращает его итог: длительность и число отмеченных в нём шагов.',
  type: 'command',
  aggregate: StudentArDef,
  callers: ['user'],
  // `visible: true` — с экранами учёбы (Ф4 трека study-time).
  visible: false,
  policy: StudentPolicy.rules.isSelf,
  input: v.object({
    streamId: F.uuid('потока'),
    studentId: F.uuid('записи студента'),
  }),
  output: SessionSummaryVo,
  errors: [
    StudentErrors.NOT_FOUND,
    StudentErrors.STUDY_CLOSED,
    StudentErrors.SESSION_NOT_OPEN,
  ],
  emits: [StudentEvents.sessionClosed],
});
