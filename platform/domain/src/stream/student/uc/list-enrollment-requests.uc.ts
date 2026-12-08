import { F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamErrors } from '../../stream/stream.errors';
import { StreamPolicy } from '../../stream/stream.policy';
import { StudentArDef } from '../student.ar';

/**
 * Ждущие решения заявки потока для его ментора или администратора
 * (`StreamPolicy.canManage`): записи потока с `isRequested()`, старые первыми;
 * `requestedAt` — момент подачи (`enrolledAt` заявки).
 */
export const ListEnrollmentRequestsUcDef = UseCaseDef.define({
  name: 'listEnrollmentRequests',
  label: 'Заявки в поток',
  description:
    'Заявки в идущий поток, по которым ментор ещё не решил, — давние первыми.',
  type: 'query',
  aggregate: StudentArDef,
  callers: ['user'],
  policy: StreamPolicy.rules.canManage,
  // Скрыт от UI, пока его не вызывает экран (UI-11).
  visible: false,
  input: v.object({ streamId: F.uuid('потока') }),
  output: v.object({
    requests: v.pipe(
      v.array(
        v.object({
          studentId: F.uuid('записи-заявки'),
          userId: F.uuid('подавшего заявку'),
          requestedAt: F.timestamp('подачи заявки'),
        }),
      ),
      v.description('Ждущие заявки потока: давние первыми'),
    ),
  }),
  errors: [StreamErrors.NOT_FOUND],
});
