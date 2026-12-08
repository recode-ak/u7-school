import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamErrors } from '../../stream/stream.errors';
import { StudentArDef } from '../student.ar';
import { StudentErrors } from '../student.errors';
import { StudentEvents } from '../student.events';
import { StudentPolicy } from '../student.policy';
import { StudentRules } from '../student.rules';

/**
 * Одобрение заявки в идущий поток ментором потока или администратором:
 * запись учится с первого шага снимка на момент одобрения. Правила — те же
 * «поток открыт», «нет живой записи» и «есть шаги», что при записи (поток
 * мог завершиться, пока заявка ждала); своя заявка в
 * `userStudents` не входит, поэтому повтор даёт `REQUEST_NOT_PENDING`.
 * Допуск к модулю не перепроверяется.
 */
export const ApproveEnrollmentRequestUcDef = UseCaseDef.define({
  name: 'approveEnrollmentRequest',
  label: 'Принять заявку в поток',
  description:
    'Принимает заявку в идущий поток: человек начинает учиться с первого шага программы потока; нельзя, если поток уже завершён или человек учится в другом потоке.',
  type: 'command',
  aggregate: StudentArDef,
  callers: ['user'],
  policy: StudentPolicy.rules.canDecideRequest,
  // Скрыт от UI, пока его не вызывает экран (UI-11).
  visible: false,
  rules: [
    StudentRules.rules.streamOpen,
    StudentRules.rules.notStudyingElsewhere,
    StudentRules.rules.streamHasSteps,
  ],
  input: v.object({
    streamId: F.uuid('потока'),
    studentId: F.uuid('записи-заявки'),
  }),
  output: v.pipe(v.optional(v.object({})), v.description('Без данных')),
  errors: [
    StudentErrors.NOT_FOUND,
    StreamErrors.NOT_FOUND,
    StudentErrors.REQUEST_NOT_PENDING,
    StudentErrors.ENROLLMENT_CLOSED,
    StudentErrors.ALREADY_STUDYING,
    StudentErrors.NO_STEPS,
  ],
  emits: [StudentEvents.requestApproved],
});
