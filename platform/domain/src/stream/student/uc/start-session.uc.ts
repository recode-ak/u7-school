import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StudentArDef } from '../student.ar';
import { StudentErrors } from '../student.errors';
import { StudentPolicy } from '../student.policy';

/**
 * «Начать занятие»: у живой записи открывает занятие или продолжает идущее
 * (`reused` — это тоже действие, таймер сбрасывается). Истёкшее занятие
 * закрывается по таймеру без события; таймер и отметки напоминаний —
 * `StudentAr.startSession`.
 */
export const StartSessionUcDef = UseCaseDef.define({
  name: 'startSession',
  label: 'Начать занятие',
  description:
    'Открывает занятие студента: шаги отмечаются только внутри занятия, бездействие закрывает его по таймеру.',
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
    startedAt: F.timestamp('начала занятия'),
    reused: F.boolean('занятие уже шло — продолжено'),
  }),
  errors: [StudentErrors.NOT_FOUND, StudentErrors.STUDY_CLOSED],
  emits: [],
});
