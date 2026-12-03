import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { STUDENT_GROUP_KEY } from '../../student-group.const';
import { GroupParticipantArDef } from '../group-participant.ar';

/**
 * Цель реакции сообщества `exclude` (В4, В11): кого вывести из группы. Вход —
 * `participantId` из события `outsiderExcluded`; вызывается без субъекта,
 * поэтому исключённость проверяет сам: вошедший снова не выводится повторно.
 */
export const ListOutsiderExclusionsUcDef = UseCaseDef.define({
  name: 'listOutsiderExclusions',
  label: 'Кого вывести из группы по исключению постороннего',
  description:
    'Цель реакции `exclude`: человек исключённого постороннего; он снова в списке или входа в обход нет — пусто.',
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
        person: F.uuid('выводимого из группы'),
      }),
    ),
    v.description('Кого вывести: исключённый посторонний; иначе пусто'),
  ),
  errors: [],
});
