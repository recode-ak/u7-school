import { ErrorDef, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Ошибки участника группы студентов школы. `label` — текст, который видит
 * организатор на экране решения (П-6), поэтому он дословный.
 */
export const GroupParticipantErrors = ErrorDef.define('GROUP_PARTICIPANT', {
  NOT_FOUND: {
    kind: 'not_found',
    label: 'Участник группы не найден',
    description: 'Записи участника группы с таким идентификатором нет.',
    payload: v.object({
      participantId: F.uuid('участника группы'),
    }),
  },
  REQUEST_NOT_PENDING: {
    kind: 'conflict',
    label: 'Заявка уже решена',
    description: 'Одобрить или отклонить можно только заявку, ждущую решения.',
  },
  NOT_OUTSIDER: {
    kind: 'conflict',
    label: 'Участник уже не в списке',
    description:
      'Исключить можно только вошедшего в группу без основания и ещё не исключённого.',
  },
  HAS_BASIS: {
    kind: 'conflict',
    label: 'У участника появилось основание — исключать нечего',
    description:
      'Участник остаётся в группе: у него есть запись студента, роль школы или решение организатора.',
  },
});
