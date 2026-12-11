import type { GroupParticipantEvents } from '@u7-scl/domain/stream/contract';
import {
  type GroupJoinRequestLingeringReminderNotificationDef,
  GroupRequestScreenDef,
} from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { loadGroupApplicant } from './group-applicant';

type Note = typeof GroupJoinRequestLingeringReminderNotificationDef;
type Payload = EventOf<
  typeof GroupParticipantEvents.joinRequestLingered
>['payload'];

/**
 * Код `groupJoinRequestLingeringReminder`: данные и ссылка — как у
 * `groupJoinRequest` (имя и ник подавшего из профиля, экран заявки по
 * участнику из события); отличается событие и текст. Получателей решает
 * `listSchoolOrganizers`.
 */
export class GroupJoinRequestLingeringReminderNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    return loadGroupApplicant(read, (payload as Payload).userId);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { participantId } = payload as Payload;
    return [GroupRequestScreenDef.at({ participantId })];
  }
}
