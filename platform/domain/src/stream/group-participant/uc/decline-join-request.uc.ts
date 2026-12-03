import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { GroupParticipantArDef } from '../group-participant.ar';
import { GroupParticipantErrors } from '../group-participant.errors';
import { GroupParticipantEvents } from '../group-participant.events';
import { GroupParticipantPolicy } from '../group-participant.policy';

/**
 * Организатор отклоняет заявку на вход (В4). Человеку бот не пишет (Р-11):
 * события `joinDeclined` ждёт только реакция сообщества `decline`. Право
 * решать — `canDecide`; переход — `GroupParticipantAr.decline`.
 */
export const DeclineJoinRequestUcDef = UseCaseDef.define({
  name: 'declineJoinRequest',
  label: 'Отклонить заявку на вход в группу',
  description:
    'Организатор школы отклоняет ждущую заявку: в группу человек не попадает, повторить заявку он может.',
  type: 'command',
  visible: true,
  aggregate: GroupParticipantArDef,
  callers: ['user'],
  policy: GroupParticipantPolicy.rules.canDecide,
  input: v.object({ participantId: F.uuid('участника группы') }),
  output: v.pipe(v.optional(v.object({})), v.description('Без данных')),
  errors: [
    GroupParticipantErrors.NOT_FOUND,
    GroupParticipantErrors.REQUEST_NOT_PENDING,
  ],
  emits: [GroupParticipantEvents.joinDeclined],
});
