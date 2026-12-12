import { F } from 'dmg-core';
import * as v from 'valibot';
import type {
  QuestionnaireCompleteItem,
  QuestionnaireTaskSource,
} from './questionnaire-tasks.types';

/**
 * Виды задач модуля анкет в «Моих задачах» — `<модуль>.<имя>` (вход
 * `openTasks`/`closeTasks`). UI сверяет вид задачи с этим словарём.
 */
export const QUESTIONNAIRE_TASK_KINDS = {
  /** Начатая обычная анкета ждёт, когда респондент её завершит. */
  complete: 'questionnaire.complete',
} as const;

/**
 * Форма `refs` задачи по виду: какие идентификаторы анкеты кладут в задачу.
 * Курс — из `ownerInfo.courseId` владельца анкеты; нет — поля нет. UI
 * разбирает ими `refs` прежде, чем дочитать карточку у анкет.
 */
export const QuestionnaireTaskRefs = {
  complete: v.object({
    questionnaireId: F.uuid('анкеты'),
    courseId: v.optional(F.uuid('курса анкеты')),
  }),
} as const;

/**
 * Конверт дела «Завершить анкету» — одно правило для реакции на `started` и
 * сверки: ключ — анкета, исполнитель — её респондент, `refs` — анкета и курс
 * владельца, если `ownerInfo.courseId` — непустая строка (тот же ключ, что в
 * выборке анкет по курсу).
 */
export class QuestionnaireCompleteTask {
  private constructor() {}

  static of({
    questionnaireId,
    respondentId,
    ownerInfo,
  }: QuestionnaireTaskSource): QuestionnaireCompleteItem {
    const courseId = ownerInfo.courseId;
    return {
      key: questionnaireId,
      refs:
        typeof courseId === 'string' && courseId !== ''
          ? { questionnaireId, courseId }
          : { questionnaireId },
      executorIds: [respondentId],
    };
  }
}
