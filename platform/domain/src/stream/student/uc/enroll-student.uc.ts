import { GetModulePrerequisiteUcDef } from '@u7-scl/domain/course/contract';
import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { ENROLLMENT_KEY_MEANING } from '../../shared/stream-fields';
import { StreamErrors } from '../../stream/stream.errors';
import { StudentArDef } from '../student.ar';
import { StudentErrors } from '../student.errors';
import { StudentEvents } from '../student.events';
import { StudentRules } from '../student.rules';

/** Исход ввода кодового слова: записан или слово неверно. */
const EnrollOutcomeVo = v.variant('outcome', [
  v.object({
    outcome: v.pipe(v.literal('enrolled'), v.description('Исход: записан')),
    studentId: F.uuid('записи студента'),
  }),
  v.object({
    outcome: v.pipe(
      v.literal('wrong_key'),
      v.description('Исход: неверное кодовое слово, попытка учтена'),
    ),
    attemptsLeft: F.int('оставшихся попыток'),
    lockedUntil: v.optional(F.timestamp('окончания блокировки записи')),
  }),
]);

/**
 * Зачисление на поток: студент — сам вызывающий (`userId` не во входе),
 * поэтому `allowAll`.
 */
export const EnrollStudentUcDef = UseCaseDef.define({
  name: 'enrollStudent',
  label: 'Записаться на поток',
  description:
    'Зачисляет вызывающего на поток: проверяет отсутствие живой записи, блокировку после неверных слов, допуск к модулю и наличие шагов; кодовое слово сверяет последним.',
  type: 'command',
  aggregate: StudentArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  // Закрытому набору слово не важно — это правило первое; ментору не важно
  // ни слово, ни остальное — второе. Дальше: попытки, живая запись, допуск,
  // шаги; слово сверяется в `execute` последним.
  rules: [
    StudentRules.rules.streamEnrolling,
    StudentRules.rules.notStreamMentor,
    StudentRules.rules.attemptsAvailable,
    StudentRules.rules.notStudyingElsewhere,
    StudentRules.rules.prerequisitePassed,
    StudentRules.rules.streamHasSteps,
  ],
  calls: [GetModulePrerequisiteUcDef],
  input: v.object({
    streamId: F.uuid('потока'),
    enrollmentKey: F.meaning(
      F.sensitive(
        v.pipe(
          v.optional(v.string()),
          v.description('Кодовое слово потока, если оно задано'),
        ),
      ),
      {
        label: ENROLLMENT_KEY_MEANING.label,
        hint: 'Слово выдаёт ментор потока — символ в символ',
      },
    ),
  }),
  output: EnrollOutcomeVo,
  errors: [
    StreamErrors.NOT_FOUND,
    StudentErrors.ENROLLMENT_CLOSED,
    StudentErrors.TOO_MANY_ATTEMPTS,
    StudentErrors.ALREADY_STUDYING,
    StudentErrors.MENTOR_CANNOT_ENROLL,
    StudentErrors.PREREQUISITE_NOT_PASSED,
    StudentErrors.NO_STEPS,
  ],
  emits: [StudentEvents.enrolled],
});
