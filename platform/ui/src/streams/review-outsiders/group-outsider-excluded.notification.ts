import {
  GetGroupRequestLinkUcDef,
  GroupParticipantEvents,
} from '@u7-scl/domain/stream/contract';
import { NotificationDef } from 'dmg-ui';
import * as v from 'valibot';
import { SchoolHubScreenDef } from '../../school/explore-school/school-hub.screen';
import {
  LONG_DECLINE_REASON,
  MARKDOWN_DECLINE_REASON,
} from '../shared/enrollment-request-data';
import {
  GROUP_INVITE_EXAMPLE_URL,
  GroupInviteUrlField,
} from '../shared/group-invite-data';

/**
 * Исключённый из группы студентов слышит об этом лично и сразу: группа — для
 * студентов потоков, менторов и организаторов школы (правило, не оценка);
 * слово организатора — ввод человека, из события как есть (до 500 символов),
 * нет — уведомление уходит без него; путь назад — записаться на поток или
 * попроситься обратно по ссылке. Ссылку с заявкой читает
 * `GetGroupRequestLinkUcDef` от имени получателя (запись участника у него есть);
 * нет ссылки или чтение отказало — уведомление уходит без неё. Платформа не
 * умеет URL-кнопку в уведомлении, поэтому ссылка — текстом в сообщении. Кнопка
 * ведёт в раздел «Школа».
 */
export const GroupOutsiderExcludedNotificationDef = NotificationDef.define({
  name: 'groupOutsiderExcluded',
  label: 'Тебя исключили из группы',
  description:
    'Человеку, которого организатор исключил из группы студентов, сообщают: он больше не в группе, группа — для студентов, менторов и организаторов школы; слово организатора, если оно есть; как вернуться — записаться на поток или попроситься обратно по ссылке; кнопка на раздел «Школа».',
  event: GroupParticipantEvents.outsiderExcluded,
  recipients: { from: 'payload', fields: ['userId'] },
  reads: [GetGroupRequestLinkUcDef],
  data: v.object({
    note: v.optional(
      v.pipe(
        v.string(),
        v.description('Слово организатора, как он его ввёл; нет — поля нет'),
      ),
    ),
    requestUrl: v.optional(GroupInviteUrlField),
  }),
  links: () => [SchoolHubScreenDef],
  examples: {
    withNote: {
      label: 'Со словом и ссылкой',
      description:
        'Организатор исключил и добавил слово; школа задала ссылку: она в последнем абзаце.',
      data: {
        note: 'Поток закончился в мае: напиши нам, если снова учишься.',
        requestUrl: GROUP_INVITE_EXAMPLE_URL,
      },
    },
    noNote: {
      label: 'Без слова',
      description:
        'Организатор исключил без слова: строки со словом нет, ссылка есть.',
      data: { requestUrl: GROUP_INVITE_EXAMPLE_URL },
    },
    noLink: {
      label: 'Без ссылки',
      description:
        'Ссылки у школы нет: остаётся один путь назад — записаться на поток.',
      data: { note: 'Поток закончился в мае.' },
    },
    long: {
      label: 'Длинное слово',
      description:
        'Слово предельной длины (500 символов) — проверка лимитов сообщения мессенджера.',
      data: {
        note: LONG_DECLINE_REASON,
        requestUrl: GROUP_INVITE_EXAMPLE_URL,
      },
    },
    markdown: {
      label: 'Спецсимволы MarkdownV2',
      description:
        'Слово со спецсимволами MarkdownV2 — проверка экранирования.',
      data: {
        note: MARKDOWN_DECLINE_REASON,
        requestUrl: GROUP_INVITE_EXAMPLE_URL,
      },
    },
  },
});
