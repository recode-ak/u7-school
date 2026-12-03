import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { GroupParticipantArDef } from '../group-participant.ar';

/**
 * Получатели уведомлений о заявках и постороннем (В4, В7, П-2): только
 * организаторы школы — из порта `school`, не менторы потоков. Query без входа,
 * вызывается системой по событию участника.
 */
export const ListSchoolOrganizersUcDef = UseCaseDef.define({
  name: 'listSchoolOrganizers',
  label: 'Организаторы школы',
  description:
    'Организаторы школы — получатели уведомлений о заявках в группу студентов и о посторонних в ней.',
  type: 'query',
  aggregate: GroupParticipantArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({}),
  output: v.pipe(
    v.array(
      v.object({
        userId: F.uuid('организатора школы'),
      }),
    ),
    v.description('Организаторы школы без повторов; никого — пусто'),
  ),
  errors: [],
});
