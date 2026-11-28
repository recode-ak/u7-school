import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { STUDENT_GROUP_KEY } from '../../student-group.const';
import { StudentArDef } from '../student.ar';

/**
 * Кого исключить из группы студентов — query реакции сообщества `exclude`.
 * Вход — поля payload `StudentEvents.abandoned` (`userId`), потребитель —
 * реакция `studentExclusion`: выход идёт в цель исключения как есть. Выход —
 * массив объектов: так его читают `targets` реакции в `dmg-ui`.
 *
 * Ответ всегда один — ушедший при любом уходе (Р-10); правило —
 * `groupExclusionsFor`, п. 12а меняет его в одном месте.
 */
export const ListGroupExclusionsUcDef = UseCaseDef.define({
  name: 'listGroupExclusions',
  label: 'Кого исключить из группы студентов',
  description:
    'Кого исключить из группы студентов школы по уходу студента с потока: ушедшего при любом уходе; исключать некого — пусто.',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({ userId: F.uuid('пользователя') }),
  output: v.pipe(
    v.array(
      v.object({
        community: v.pipe(
          v.literal(STUDENT_GROUP_KEY),
          v.description('Ключ сообщества группы студентов школы'),
        ),
        person: F.uuid('исключаемого'),
      }),
    ),
    v.description('Кого исключить: ушедший из группы; некого — пусто'),
  ),
  errors: [],
});
