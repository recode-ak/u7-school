import type { GroupReviewEvents } from '@u7-scl/domain/stream/contract';
import {
  type AlumniReviewDueNotificationDef,
  AlumniReviewScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof AlumniReviewDueNotificationDef;
type Payload = EventOf<typeof GroupReviewEvents.requested>['payload'];

/**
 * Код `alumniReviewDue`: число людей уже в payload события круга пересмотра,
 * чтений нет. Получателей решает `listSchoolOrganizers` (организатор и ментор
 * в одном лице — одно сообщение); ссылка — экран «Пересмотр выпускников» без
 * параметров. Пустой круг событие не пишет — уведомление не уходит.
 */
export class AlumniReviewDueNotificationCode extends NotificationCode<Note> {
  override async load({ payload }: NotificationLoadContext<Note>) {
    const { count } = payload as Payload;
    return ok({ count });
  }

  override links(_data: unknown, _payload: unknown): readonly Address[] {
    return [AlumniReviewScreenDef.at({})];
  }
}
