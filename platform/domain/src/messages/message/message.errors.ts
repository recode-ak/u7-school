import { ErrorDef, F } from 'dmg-core';
import * as v from 'valibot';

/**
 * Ошибки агрегата `message`, группа `MESSAGE` (ERR-04). Неизвестный адресат —
 * `UserErrors.NOT_FOUND` ссылкой (ERR-03); чужое сообщение — `ACCESS_DENIED`
 * от Policy; длина текста — `INPUT_VALIDATION` схемы входа.
 */
export const MessageErrors = ErrorDef.define('MESSAGE', {
  NOT_FOUND: {
    kind: 'not_found',
    label: 'Сообщение не найдено',
    description: 'Сообщения с таким идентификатором нет.',
    payload: v.object({ messageId: F.uuid('сообщения') }),
  },
  RECIPIENT_UNREACHABLE: {
    kind: 'conflict',
    label: 'Человек закрыл личные сообщения от бота',
    description:
      'Адресат заблокировал бота: сообщение до него не дойдёт, поэтому не записывается.',
    payload: v.object({ toUserId: F.uuid('адресата') }),
  },
  RECIPIENT_IS_SELF: {
    kind: 'conflict',
    label: 'Нельзя написать самому себе',
    description: 'Отправитель и адресат совпадают.',
    payload: v.object({ userId: F.uuid('отправителя и адресата') }),
  },
  REPLY_TARGET_INVALID: {
    kind: 'conflict',
    label:
      'Ответить можно только на сообщение, которое тебе написал этот человек',
    description:
      'Цель ответа не найдена, адресована не отправителю или написана не адресатом; один код на все случаи — не выдаёт существование чужих сообщений.',
    payload: v.object({ replyTo: F.uuid('сообщения, на которое ответ') }),
  },
});
