import {
  GetStreamUcDef,
  type StreamEvents,
} from '@u7-scl/domain/stream/contract';
import type { StreamTopicWelcomeNotificationDef } from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof StreamTopicWelcomeNotificationDef;
type Payload = EventOf<typeof StreamEvents.topicAttached>['payload'];

/**
 * Код `streamTopicWelcome`: название потока, день и время старта по зоне
 * школы и место — из `getStream` по `streamId` события (читает система: у
 * места получателя-человека нет). Ссылок нет — приветствие видит вся группа
 * (UI-41).
 */
export class StreamTopicWelcomeNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    const { streamId } = payload as Payload;
    const stream = await read(GetStreamUcDef, { streamId });
    if (!stream.ok) return stream;
    const { title, startDay, startTime, venue } = stream.value;
    return ok({
      streamTitle: title,
      startDay,
      startTime,
      ...(venue === undefined ? {} : { venue }),
    });
  }

  override links(_data: unknown, _payload: unknown): readonly Address[] {
    return [];
  }
}
