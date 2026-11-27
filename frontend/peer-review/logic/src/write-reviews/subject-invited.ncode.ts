import type { ReviewCampaignEvents } from '@u7-scl/domain/peer-review/contract';
import { GetStreamUcDef } from '@u7-scl/domain/stream/contract';
import {
  ReviewCampaignScreenDef,
  type SubjectInvitedNotificationDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof SubjectInvitedNotificationDef;
type Payload = EventOf<typeof ReviewCampaignEvents.created>['payload'];

/** Код `subjectInvited`: название потока читается от имени получателя, контекст и исход — из payload; ссылка — кампания. */
export class SubjectInvitedNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const created = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId: created.scopeId });
    if (!stream.ok) return stream;
    return ok({
      context: created.context,
      title: stream.value.title,
      outcome: created.subjectOutcome,
    });
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const created = payload as Payload;
    return [ReviewCampaignScreenDef.at({ campaignId: created.campaignId })];
  }
}
