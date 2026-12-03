import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { GroupParticipantArDef } from '../group-participant.ar';
import { GroupParticipantErrors } from '../group-participant.errors';
import { GroupParticipantPolicy } from '../group-participant.policy';
import { GroupJoinRequestStatus } from '../group-participant.state';

/**
 * Заявка для экрана решения (В4, В10): статус, человек, подавший её, и момент подачи. Видят
 * те, кто вправе решать (`canDecide`); старое сообщение открывает текущую
 * заявку участника (П-1) — адрес входа `participantId`. Заявки нет — ошибка
 * `NOT_FOUND`: экран решения без заявки не открывается.
 */
export const GetGroupJoinRequestUcDef = UseCaseDef.define({
  name: 'getGroupJoinRequest',
  label: 'Заявка на вход в группу',
  description:
    'Текущая заявка участника группы: статус и подавший — для экрана решения организатора.',
  type: 'query',
  visible: true,
  aggregate: GroupParticipantArDef,
  callers: ['user'],
  policy: GroupParticipantPolicy.rules.canDecide,
  input: v.object({ participantId: F.uuid('участника группы') }),
  output: v.object({
    userId: F.uuid('подавшего заявку'),
    status: GroupJoinRequestStatus,
    requestedAt: F.timestamp('подачи заявки'),
  }),
  errors: [GroupParticipantErrors.NOT_FOUND],
});
