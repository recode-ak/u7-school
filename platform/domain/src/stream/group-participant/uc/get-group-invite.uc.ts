import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { GroupParticipantArDef } from '../group-participant.ar';

/**
 * Ссылка школы на группу студентов для экранов вызывающего (В8, Р-14):
 * `inviteUrl` приходит, только если у вызывающего есть основание остаться в
 * группе (Р-10, П-8) и школа задала ссылку; иначе — пусто, без ошибки.
 * `allowAll`: спрашивают только про себя, ни `userId`, ни записей во входе
 * нет.
 */
export const GetGroupInviteUcDef = UseCaseDef.define({
  name: 'getGroupInvite',
  label: 'Ссылка в группу студентов',
  description:
    'Ссылка школы на группу студентов — для кнопки «Войти в группу» у того, у кого есть основание остаться в группе.',
  type: 'query',
  visible: true,
  aggregate: GroupParticipantArDef,
  callers: ['user'],
  policy: allowAll,
  input: v.object({}),
  output: v.object({
    inviteUrl: v.optional(F.string('Ссылка на группу студентов школы')),
  }),
  errors: [],
});
