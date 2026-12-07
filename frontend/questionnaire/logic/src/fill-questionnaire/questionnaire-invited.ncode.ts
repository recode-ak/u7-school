import type { QuestionnaireEvents } from '@u7-scl/domain/questionnaire/contract';
import {
  type QuestionnaireInvitedNotificationDef,
  QuestionnaireScreenDef,
} from '@u7-scl/ui';
import { type EventOf, ok } from 'dmg-core';
import {
  type Address,
  NotificationCode,
  type NotificationLoadContext,
} from 'dmg-ui';

type Note = typeof QuestionnaireInvitedNotificationDef;
type Payload = EventOf<typeof QuestionnaireEvents.invited>['payload'];

/** Код `questionnaireInvited`: данных нет, ссылка — экран анкеты с «Начать» и «Пропустить». */
export class QuestionnaireInvitedNotificationCode extends NotificationCode<Note> {
  override async load(_context: NotificationLoadContext<Note>) {
    return ok({});
  }

  override links(_data: unknown, payload: unknown): readonly Address[] {
    const { questionnaireId } = payload as Payload;
    return [QuestionnaireScreenDef.at({ questionnaireId })];
  }
}
