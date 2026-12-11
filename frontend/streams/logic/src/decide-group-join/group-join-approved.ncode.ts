import { GetGroupInviteUcDef } from '@u7-scl/domain/stream/contract';
import type { GroupJoinApprovedNotificationDef } from '@u7-scl/ui';
import { ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof GroupJoinApprovedNotificationDef;

/**
 * Код `groupJoinApproved`: ссылку школы на группу читает `getGroupInvite` от
 * имени получателя — отдаст только тому, у кого есть основание (одобренная
 * организатором заявка — основание). Пусто или отказ чтения — данных без
 * ссылки: уведомление «приняли» уходит в любом случае. Ссылок-кнопок нет —
 * платформа не умеет URL-кнопку в уведомлении, ссылка идёт текстом.
 */
export class GroupJoinApprovedNotificationCode extends NotificationCode<Note> {
  override async load({ read }: NotificationLoadContext<Note>) {
    const invite = await read(GetGroupInviteUcDef, {});
    const inviteUrl = invite.ok ? invite.value.inviteUrl : undefined;
    return ok(inviteUrl === undefined ? {} : { inviteUrl });
  }

  override links(_data: unknown, _payload: unknown): readonly Address[] {
    return [];
  }
}
