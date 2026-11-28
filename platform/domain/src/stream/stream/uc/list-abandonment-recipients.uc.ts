import { allowAll, F, UseCaseDef } from 'dmg-core';
import * as v from 'valibot';
import { StreamArDef } from '../stream.ar';
import { StreamState } from '../stream.state';

const { entries } = StreamState;

/**
 * Адресаты уведомления об уходе студента с потока: правило пропуска решает
 * `AbandonmentRecipientsDqs` по инициатору и причине ухода, поэтому выход —
 * массив объектов для получателей `from: 'query'` в `dmg-ui`. Пустой ответ —
 * сообщать некому; поля адресатов необязательны: вид уведомления берёт своё
 * (`mentorId` или `userId`), а идентификатор студента выдаётся только когда
 * адресат — он сам.
 *
 * `allowAll`: ответ не зависит от субъекта, вызывающий — только система.
 */
export const ListAbandonmentRecipientsUcDef = UseCaseDef.define({
  name: 'listAbandonmentRecipients',
  label: 'Кого известить об уходе студента',
  description:
    'Адресаты уведомления об уходе студента: ментор потока, если студент ушёл сам, и сам студент, если его сняли за бездействие; в остальных случаях — пусто.',
  type: 'query',
  aggregate: StreamArDef,
  callers: ['system'],
  policy: allowAll,
  input: v.object({
    streamId: F.uuid('потока'),
    userId: F.uuid('пользователя'),
    who: F.picklist(['self', 'mentor'], 'инициатора ухода'),
    cause: F.picklist(
      ['voluntary', 'inactivity', 'by_mentor'],
      'причины ухода',
    ),
  }),
  output: v.pipe(
    v.array(
      v.object({
        mentorId: v.pipe(
          v.optional(entries.mentorId),
          v.description('Ментор потока, которому сообщают об уходе'),
        ),
        userId: v.pipe(
          v.optional(F.uuid('пользователя')),
          v.description('Ушедший студент, которому сообщают о снятии'),
        ),
      }),
    ),
    v.description('Адресаты уведомления об уходе; сообщать некому — пусто'),
  ),
  errors: [],
});
