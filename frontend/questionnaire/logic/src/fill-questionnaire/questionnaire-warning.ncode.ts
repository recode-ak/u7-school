import type { QuestionnaireEvents } from '@u7-scl/domain/questionnaire/contract';
import {
  QuestionnaireScreenDef,
  type QuestionnaireWarningNotificationDef,
} from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { ReminderData } from '../shared/reminder-data';

type Note = typeof QuestionnaireWarningNotificationDef;
type Payload = EventOf<typeof QuestionnaireEvents.abandonWarning>['payload'];

/** Код `questionnaireWarning`: данные те же, что у «продолжим», ссылка — экран анкеты. */
export class QuestionnaireWarningNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    return ReminderData.load(payload as Payload, read);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { questionnaireId } = payload as Payload;
    return [QuestionnaireScreenDef.at({ questionnaireId })];
  }
}
