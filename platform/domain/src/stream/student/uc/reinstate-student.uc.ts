import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamErrors } from '../../stream/stream.errors';
import { StudentArDef } from '../student.ar';
import { StudentErrors } from '../student.errors';
import { StudentEvents } from '../student.events';
import { StudentPolicy } from '../student.policy';
import { StudentRules } from '../student.rules';

/**
 * Возврат выбывшего в идущий поток ментором потока или администратором.
 * Шаг возобновления выбирает `StudentReinstatementDcs` по снимку потока. Своя
 * запись в `userStudents` не входит, поэтому повтор даёт `NOT_ABANDONED`, а
 * не `ALREADY_STUDYING`. Допуск к модулю не перепроверяется.
 */
export const ReinstateStudentUcDef = UseCaseDef.define({
  name: 'reinstateStudent',
  label: 'Вернуть студента в поток',
  description:
    'Возвращает выбывшего студента в идущий поток: он снова учится с прежними шагами, причина ухода снимается, бездействие считается от возврата; нельзя, если поток не идёт или человек учится в другом потоке.',
  type: 'command',
  aggregate: StudentArDef,
  callers: ['user'],
  policy: StudentPolicy.rules.canReinstate,
  // Скрыт от UI, пока его не вызывает экран (UI-11).
  visible: false,
  rules: [
    StudentRules.rules.streamRunning,
    StudentRules.rules.notStudyingElsewhere,
  ],
  input: v.object({
    streamId: F.uuid('потока'),
    studentId: F.uuid('записи студента'),
  }),
  output: v.pipe(v.optional(v.object({})), v.description('Без данных')),
  errors: [
    StudentErrors.NOT_FOUND,
    StreamErrors.NOT_FOUND,
    StudentErrors.NOT_ABANDONED,
    StudentErrors.RETURN_CLOSED,
    StudentErrors.ALREADY_STUDYING,
  ],
  emits: [StudentEvents.reinstated],
});
