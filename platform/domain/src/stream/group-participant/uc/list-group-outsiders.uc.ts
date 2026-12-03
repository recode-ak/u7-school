import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { GroupParticipantArDef } from '../group-participant.ar';
import { GroupParticipantPolicy } from '../group-participant.policy';

/**
 * «Участники без основания» (В4, В10, UI-38): `key` — идентификатор участника
 * (адрес экрана), `userId` и `since` — кто и когда вошёл в обход. Кто виден,
 * решает `GroupOutsidersDqs`; вход пуст, видят только те, кто вправе решать.
 */
export const ListGroupOutsidersUcDef = UseCaseDef.define({
  name: 'listGroupOutsiders',
  label: 'Участники без основания',
  description:
    'Список посторонних в группе студентов школы: вошедшие без основания, первым — вошедший раньше.',
  type: 'query',
  visible: true,
  aggregate: GroupParticipantArDef,
  callers: ['user'],
  policy: GroupParticipantPolicy.rules.canDecide,
  input: v.object({}),
  output: v.pipe(
    v.array(
      v.object({
        key: F.uuid('участника группы'),
        userId: F.uuid('пользователя'),
        since: F.timestamp('входа в группу'),
      }),
    ),
    v.description('Посторонние в группе: участник, человек и время входа'),
  ),
  errors: [],
});
