import type { GroupParticipantEvents } from '@u7-scl/domain/stream/contract';
import {
  type GroupJoinRequestNotificationDef,
  GroupRequestScreenDef,
} from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { loadGroupApplicant } from './group-applicant';

type Note = typeof GroupJoinRequestNotificationDef;
type Payload = EventOf<typeof GroupParticipantEvents.joinRequested>['payload'];

/**
 * Код `groupJoinRequest`: имя и ник подавшего — из профиля, который заводит
 * регистрация гостя по заявке; читается от имени получателя. Нет профиля —
 * данных без имени (текст — только факт заявки). Ссылка — экран заявки по
 * участнику из события. Получателей решает `listSchoolOrganizers`.
 */
export class GroupJoinRequestNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    return loadGroupApplicant(read, (payload as Payload).userId);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { participantId } = payload as Payload;
    return [GroupRequestScreenDef.at({ participantId })];
  }
}
