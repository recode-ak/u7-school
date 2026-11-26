import { GetCoursesIncludingModuleUcDef } from '@u7-scl/domain/course/contract';
import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamArDef } from '../stream.ar';
import { StreamState } from '../stream.state';

const { entries } = StreamState;

/**
 * Менторы курса — получатели уведомлений по курсу: менторы потоков всех
 * статусов по модулям, входящим в курс (решает модуль курсов). Выход —
 * массив объектов: так его читают получатели `from: 'query'` в `dmg-ui`.
 *
 * `allowAll`: ответ не зависит от субъекта, вызывающий — только система.
 */
export const ListCourseMentorsUcDef = UseCaseDef.define({
  name: 'listCourseMentors',
  label: 'Менторы курса',
  description:
    'Менторы, когда-либо ведшие потоки по модулям курса, без повторов, — для получателей уведомлений.',
  type: 'query',
  aggregate: StreamArDef,
  callers: ['system'],
  policy: allowAll,
  calls: [GetCoursesIncludingModuleUcDef],
  input: v.object({
    courseId: F.uuid('курса'),
    exceptUserId: v.pipe(
      v.optional(F.uuid('пользователя')),
      v.description('Пользователь, которого не включать в ответ'),
    ),
  }),
  output: v.pipe(
    v.array(v.object({ mentorId: entries.mentorId })),
    v.description('Менторы курса без повторов'),
  ),
  errors: [],
});
