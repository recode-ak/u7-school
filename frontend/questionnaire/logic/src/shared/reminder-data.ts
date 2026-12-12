import type { GetCourseUcDef } from '@o-scl/domain/course/contract';
import {
  GetRespondentViewUcDef,
  QuestionnaireErrors,
} from '@o-scl/domain/questionnaire/contract';
import { QuestionnaireProgress } from '@o-scl/fe-app';
import type { QuestionnaireContinueNotificationDef } from '@o-scl/ui';
import { type DomainError, err, ok, type Result } from 'dmg-core';
import type { NotificationDataOf, ReadPort } from 'dmg-ui';
import { OwnerCourse } from './owner-course';
import type { ReminderEvent } from './reminder-data.types';

/** Данные напоминаний: у «продолжим» и «скоро закроется» схема одна. */
type Data = NotificationDataOf<typeof QuestionnaireContinueNotificationDef>;

/** Чтения напоминаний: анкета респондента и курс владельца. */
type ReminderRead = ReadPort<{
  readonly reads: readonly [
    typeof GetRespondentViewUcDef,
    typeof GetCourseUcDef,
  ];
}>;

/**
 * Данные напоминаний «продолжим» и «скоро закроется»: сколько вопросов
 * осталось (считая текущий) и название курса. Анкета не в работе — гонка
 * события с завершением или закрытием: отказ, уведомления нет.
 */
export class ReminderData {
  private constructor() {}

  static async load(
    payload: ReminderEvent,
    read: ReminderRead,
  ): Promise<Result<Data, DomainError>> {
    const view = await read(GetRespondentViewUcDef, {
      questionnaireId: payload.questionnaireId,
    });
    if (!view.ok) return view;
    const { status, question } = view.value;
    if (status !== 'in_progress' || question === undefined) {
      return err(QuestionnaireErrors.NOT_IN_PROGRESS.make());
    }
    const course = await OwnerCourse.titleOf(payload.ownerInfo, read);
    return ok({
      remaining: QuestionnaireProgress.remaining(question),
      ...(course === undefined ? {} : { course }),
    });
  }
}
