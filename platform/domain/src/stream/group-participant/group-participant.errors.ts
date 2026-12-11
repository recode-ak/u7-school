import { ErrorDef, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Ошибки участника группы студентов школы. `label` — текст, который видит
 * организатор на экране решения, поэтому он дословный.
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
      'Исключить или оставить можно только вошедшего в группу без основания, о котором ещё не решали.',
  },
  HAS_BASIS: {
    kind: 'conflict',
    label: 'У участника появилось основание — решать нечего',
    description:
      'Участник остаётся в группе: у него есть запись студента, роль школы или решение организатора.',
  },
});
