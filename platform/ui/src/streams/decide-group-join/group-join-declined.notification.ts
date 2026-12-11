import { GroupParticipantEvents } from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { SchoolHubScreenDef } from '../../school/explore-school/school-hub.screen';
import {
  LONG_DECLINE_REASON,
  MARKDOWN_DECLINE_REASON,
} from '../shared/enrollment-request-data';

/**
 * Подавший заявку в группу студентов слышит отказ: группа — для студентов
 * потоков, менторов и организаторов; слово организатора — ввод человека, берётся
 * из события как есть (до 500 символов), его нет — уведомление уходит без него.
 * Ссылка ведёт в раздел «Школа»: посмотреть школу можно и без группы.
 */
export const GroupJoinDeclinedNotificationDef = NotificationDef.define({
  name: 'groupJoinDeclined',
  label: 'Заявку в группу не приняли',
  description:
    'Человеку, подавшему заявку в группу студентов, сообщают об отказе: группа — для студентов, менторов и организаторов школы; слово организатора, если оно есть; ссылка на раздел «Школа», где можно посмотреть школу без группы.',
  event: GroupParticipantEvents.joinDeclined,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [],
  data: v.object({
    note: v.optional(
      v.pipe(
        v.string(),
        v.description('Слово организатора, как он его ввёл; нет — поля нет'),
      ),
    ),
  }),
  links: () => [SchoolHubScreenDef],
  examples: {
    withNote: {
      label: 'Со словом организатора',
      description: 'Организатор отказал и добавил слово.',
      data: { note: 'Набор в январе: напиши нам, когда он откроется.' },
    },
    noNote: {
      label: 'Без слова',
      description: 'Организатор отказал без слова: строки со словом нет.',
      data: {},
    },
    long: {
      label: 'Длинное слово',
      description:
        'Слово предельной длины (500 символов) — проверка лимитов сообщения мессенджера.',
      data: { note: LONG_DECLINE_REASON },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Слово со спецсимволами MarkdownV2 — проверка экранирования.',
      data: { note: MARKDOWN_DECLINE_REASON },
    },
  },
});
