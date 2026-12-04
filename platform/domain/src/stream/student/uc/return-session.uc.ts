import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StudentArDef } from '../student.ar';
import { StudentErrors } from '../student.errors';
import { StudentPolicy } from '../student.policy';

/**
 * «Вернуть занятие», закрытое по таймеру, — в окне возврата от автозакрытия
 * (3 часа): перерыв входит в занятие целиком. Границы окна и выбор отказа —
 * `StudentAr.returnSession`.
 */
export const ReturnSessionUcDef = UseCaseDef.define({
  name: 'returnSession',
  label: 'Вернуть занятие',
  description:
    'Снова открывает последнее занятие, закрытое по таймеру, если окно возврата не прошло.',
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
  output: v.object({
    idleMinutes: F.int('Минут без действий до автозакрытия занятия'),
  }),
  errors: [
    StudentErrors.NOT_FOUND,
    StudentErrors.STUDY_CLOSED,
    StudentErrors.NOTHING_TO_RETURN,
    StudentErrors.RETURN_EXPIRED,
    StudentErrors.SESSION_SUPERSEDED,
  ],
  emits: [],
});
