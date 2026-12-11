import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { GroupParticipantArDef } from '../group-participant.ar';

/**
 * Ссылка школы на группу студентов, по которой человек просится в группу:
 * заявку решает организатор, если основания нет. `requestUrl` приходит тому,
 * о ком у школы есть запись участника группы (подавал заявку или входил в
 * группу), и если школа задала ссылку; иначе — пусто, без ошибки.
 * `allowAll`: спрашивают только про себя, ни `userId`, ни записей во входе
 * нет. В отличие от `getGroupInvite`, основания не требуется: ссылка не
 * обещает вход без решения организатора.
 */
export const GetGroupRequestLinkUcDef = UseCaseDef.define({
  name: 'getGroupRequestLink',
  label: 'Ссылка в группу с заявкой',
  description:
    'Ссылка школы на группу студентов, по которой человек просится в группу: заявку решает организатор, если основания нет. Приходит тому, о ком у школы есть запись участника группы.',
  type: 'query',
  visible: true,
  aggregate: GroupParticipantArDef,
  callers: ['user'],
  policy: allowAll,
  input: v.object({}),
  output: v.object({
    requestUrl: v.optional(
      F.string('Ссылка школы в группу студентов с заявкой'),
    ),
  }),
  errors: [],
});
