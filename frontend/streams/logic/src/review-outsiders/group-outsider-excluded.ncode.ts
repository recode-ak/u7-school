import {
  GetGroupRequestLinkUcDef,
  type GroupParticipantEvents,
} from '@o-scl/domain/stream/contract';
import {
  type GroupOutsiderExcludedNotificationDef,
  SchoolHubScreenDef,
} from '@o-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof GroupOutsiderExcludedNotificationDef;
type Payload = EventOf<
  typeof GroupParticipantEvents.outsiderExcluded
>['payload'];

/**
 * Код `groupOutsiderExcluded`: слово организатора — из события как есть (режет
 * по лимиту и экранирует транспорт, не код); слова нет — данных без поля.
 * Ссылку «попроситься обратно» читает `getGroupRequestLink` от имени
 * получателя; пусто или отказ чтения — данные без ссылки: уведомление уходит в
 * любом случае. Ссылка идёт кнопкой
 * «Попроситься обратно» (действие `askBack`, адрес — `requestUrl`); ссылка на
 * экран — хаб школы.
 */
export class GroupOutsiderExcludedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const { note } = payload as Payload;
    const link = await read(GetGroupRequestLinkUcDef, {});
    const requestUrl = link.ok ? link.value.requestUrl : undefined;
    return ok({
      ...(note === undefined ? {} : { note }),
      ...(requestUrl === undefined ? {} : { requestUrl }),
    });
  }

  override links(_data: unknown, _payload: unknown): readonly Address[] {
    return [SchoolHubScreenDef.at({})];
  }
}
