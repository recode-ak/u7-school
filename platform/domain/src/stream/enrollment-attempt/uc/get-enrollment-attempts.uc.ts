import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamErrors } from '../../stream/stream.errors';
import { EnrollmentAttemptArDef } from '../enrollment-attempt.ar';

/**
 * Попытки ввода кодового слова для экрана записи (Р-7): сколько осталось и до
 * какого времени запись закрыта у вызывающего. `allowAll`: спрашивают только
 * про себя, ни `userId`, ни записи во входе нет. Записи пары нет — три
 * попытки: поток без слова записей попыток не заводит.
 */
export const GetEnrollmentAttemptsUcDef = UseCaseDef.define({
  name: 'getEnrollmentAttempts',
  label: 'Попытки записаться на поток',
  description:
    'Сколько попыток ввести кодовое слово осталось вызывающему и до какого времени запись закрыта.',
  type: 'query',
  aggregate: EnrollmentAttemptArDef,
  callers: ['user'],
  visible: true,
  policy: allowAll,
  input: v.object({ streamId: F.uuid('потока') }),
  output: v.object({
    attemptsLeft: F.int('оставшихся попыток'),
    lockedUntil: v.optional(F.timestamp('окончания блокировки записи')),
  }),
  errors: [StreamErrors.NOT_FOUND],
});
