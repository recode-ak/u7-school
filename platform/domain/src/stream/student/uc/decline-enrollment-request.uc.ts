import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamErrors } from '../../stream/stream.errors';
import { StudentArDef } from '../student.ar';
import { StudentErrors } from '../student.errors';
import { StudentEvents } from '../student.events';
import { StudentPolicy } from '../student.policy';

/**
 * Отклонение заявки в идущий поток ментором потока или администратором.
 * Правил нет: отклонить можно всегда, повторная заявка — новой записью.
 */
export const DeclineEnrollmentRequestUcDef = UseCaseDef.define({
  name: 'declineEnrollmentRequest',
  label: 'Отклонить заявку в поток',
  description:
    'Отклоняет заявку в идущий поток; человек может подать заявку снова.',
  type: 'command',
  aggregate: StudentArDef,
  callers: ['user'],
  policy: StudentPolicy.rules.canDecideRequest,
  // Скрыт от UI, пока его не вызывает экран (UI-11).
  visible: false,
  input: v.object({
    streamId: F.uuid('потока'),
    studentId: F.uuid('записи-заявки'),
  }),
  output: v.pipe(v.optional(v.object({})), v.description('Без данных')),
  errors: [
    StudentErrors.NOT_FOUND,
    StreamErrors.NOT_FOUND,
    StudentErrors.REQUEST_NOT_PENDING,
  ],
  emits: [StudentEvents.requestDeclined],
});
