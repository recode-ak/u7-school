import { RespondentViewSchema } from '@u7-scl/domain/questionnaire/contract';
import { F } from 'dmg-core';
import * as v from 'valibot';

/** Строка отметки варианта множественного вопроса: код и подпись варианта. */
export const MarkRow = v.object({
  code: v.pipe(v.string(), v.description('Код варианта ответа')),
  label: v.pipe(v.string(), v.description('Подпись варианта')),
});

const { kind, status, inviteText, whyText, completionText, question } =
  RespondentViewSchema.entries;

/**
 * Данные экрана «Анкета»: поля анкеты глазами респондента без предупреждения
 * отмены, признак приглашения стандартной анкеты, отмеченные варианты
 * (`chosen`) и строки отметок множественного вопроса.
 */
export const QuestionnaireData = v.object({
  kind,
  status,
  inviteText,
  whyText,
  completionText,
  question,
  intro: v.optional(
    v.pipe(
      v.boolean(),
      v.description(
        'Приглашение стандартной анкеты перед первым вопросом (параметр адреса intro)',
      ),
    ),
  ),
  chosen: v.optional(
    v.pipe(
      F.sensitive(v.array(v.string())),
      v.description(
        'Коды отмеченных вариантов: у одиночного — прежний ответ, на шаге уточнения — записанный ответ, у множественного — отметки адреса или прежний ответ; у текстового нет',
      ),
    ),
  ),
  marks: v.optional(
    v.pipe(
      v.array(MarkRow),
      v.description(
        'Строки отметок множественного вопроса; у других видов вопроса нет',
      ),
    ),
  ),
});

/** Поля данных напоминаний об анкете: сколько вопросов осталось и по какому курсу. */
export const ReminderFields = {
  remaining: v.pipe(
    v.number(),
    v.integer(),
    v.minValue(1),
    v.description('Сколько вопросов осталось, считая текущий'),
  ),
  course: v.optional(
    v.pipe(
      v.string(),
      v.description('Название курса владельца анкеты; нет — анкета без курса'),
    ),
  ),
};
