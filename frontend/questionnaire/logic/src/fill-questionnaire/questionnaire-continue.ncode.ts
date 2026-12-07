import type { QuestionnaireEvents } from '@u7-scl/domain/questionnaire/contract';
import {
  type QuestionnaireContinueNotificationDef,
  QuestionnaireScreenDef,
} from '@u7-scl/ui';
import type { EventOf } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';
import { ReminderData } from '../shared/reminder-data';

type Note = typeof QuestionnaireContinueNotificationDef;
type Payload = EventOf<typeof QuestionnaireEvents.continueInvite>['payload'];

/** Код `questionnaireContinue`: число оставшихся вопросов и курс читаются от имени получателя, ссылка — экран анкеты. */
export class QuestionnaireContinueNotificationCode extends NotificationCode<Note> {
  override async load({ payload, read }: NotificationLoadContext<Note>) {
    return ReminderData.load(payload as Payload, read);
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { questionnaireId } = payload as Payload;
    return [QuestionnaireScreenDef.at({ questionnaireId })];
  }
}
