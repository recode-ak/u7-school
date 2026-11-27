import type { ReviewCampaignEvents } from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import { GetUsersByIdsUcDef } from '@u7-scl/domain/user/contract';
import {
  type MentorInvitedNotificationDef,
  ReviewCampaignScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof MentorInvitedNotificationDef;
type Payload = EventOf<typeof ReviewCampaignEvents.created>['payload'];

/** Код `mentorInvited`: название потока и имя подопечного читаются от имени ментора; нет профиля — данные без имени. */
export class MentorInvitedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const created = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId: created.scopeId });
    if (!stream.ok) return stream;
    const users = await read(GetUsersByIdsUcDef, {
      userIds: [created.subjectId],
    });
    if (!users.ok) return users;
    const name = users.value.find(
      (user) => user.uuid === created.subjectId,
    )?.name;
    return ok({
      context: created.context,
      title: stream.value.title,
      outcome: created.subjectOutcome,
      ...(name === undefined ? {} : { name }),
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const created = payload as Payload;
    return [ReviewCampaignScreenDef.at({ campaignId: created.campaignId })];
  }
}
