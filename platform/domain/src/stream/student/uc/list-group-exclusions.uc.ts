import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { STUDENT_GROUP_KEY } from '../../student-group.const';
import { StudentArDef } from '../student.ar';

/**
 * Кого исключить из группы студентов — query реакции сообщества `exclude`
 * (D-UI-59). Вызывается без субъекта, поэтому сам проверяет текущее
 * состояние: повтор устаревшего события не исключает вернувшегося. Вход —
 * поле payload `StudentEvents.abandoned` (`studentId`), цель исключения
 * в нём не передаётся: её берёт из записи студента `GroupExclusionsDqs`.
 * Выход — массив объектов: так его читают `targets` реакции в `dmg-ui`.
 */
export const ListGroupExclusionsUcDef = UseCaseDef.define({
  name: 'listGroupExclusions',
  label: 'Кого исключить из группы студентов',
  description:
    'Кого исключить из группы студентов школы по уходу студента с потока: пользователя записи, если у него нет другой живой записи; иначе или без записи — пусто.',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({ studentId: F.uuid('записи студента') }),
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
    v.description(
      'Кого исключить: ушедший, если не вернулся и не учится; иначе пусто',
    ),
  ),
  errors: [],
});
