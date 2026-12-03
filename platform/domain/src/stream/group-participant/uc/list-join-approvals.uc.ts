import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { STUDENT_GROUP_KEY } from '../../student-group.const';
import { GroupParticipantArDef } from '../group-participant.ar';

/**
 * Цель реакции сообщества `approve` (В4, В11): кого пустить в группу. Вход —
 * `participantId` из события `joinApproved`; вызывается без субъекта по
 * событию, поэтому статус проверяет сам: повтор устаревшего события не пускает
 * того, чью заявку уже отклонили или отменили.
 */
export const ListJoinApprovalsUcDef = UseCaseDef.define({
  name: 'listJoinApprovals',
  label: 'Кого пустить в группу по одобренной заявке',
  description:
    'Цель реакции `approve`: человек одобренной заявки; заявка ждёт решения, отклонена или её нет — пусто.',
  type: 'query',
  aggregate: GroupParticipantArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({ participantId: F.uuid('участника группы') }),
  output: v.pipe(
    v.array(
      v.object({
        community: v.pipe(
          v.literal(STUDENT_GROUP_KEY),
          v.description('Ключ сообщества группы студентов школы'),
        ),
        person: F.uuid('пускаемого в группу'),
      }),
    ),
    v.description('Кого пустить: человек одобренной заявки; иначе пусто'),
  ),
  errors: [],
});
