import type { StreamEvents } from '@u7-scl/domain/stream/contract';
import {
  StreamNextScreenDef,
  type TopicRemovalSoonNotificationDef,
} from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { GraduateChoice } from './graduate-choice';

type Note = typeof TopicRemovalSoonNotificationDef;
type Payload = EventOf<typeof StreamEvents.topicRemovalAnnounced>['payload'];

/**
 * Код `topicRemovalSoon`: данные выпускника о выборе — `GraduateChoice`, как
 * у «Поток завершён». Дня нет — тему сняли между событием и чтением. Ссылка —
 * «Что дальше?» потока из payload.
 */
export class TopicRemovalSoonNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    return new GraduateChoice(read).load((payload as Payload).streamId);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    return [
      StreamNextScreenDef.at({ streamId: (payload as Payload).streamId }),
    ];
  }
}
