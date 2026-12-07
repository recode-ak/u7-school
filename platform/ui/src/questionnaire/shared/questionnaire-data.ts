import { RespondentViewSchema } from '@u7-scl/domain/questionnaire/contract';
import * as v from 'valibot';

/** Строка отметки варианта множественного вопроса: код и готовая подпись (с меткой «✅ » у отмеченных). */
export const MarkRow = v.object({
  code: v.pipe(v.string(), v.description('Код варианта ответа')),
  label: v.pipe(
    v.string(),
    v.description('Подпись строки; отмеченный вариант начинается с «✅ »'),
  ),
});

const { kind, status, inviteText, whyText, completionText, question } =
  RespondentViewSchema.entries;

/**
 * Данные экрана «Анкета»: поля анкеты глазами респондента без предупреждения
 * отмены, признак приглашения стандартной анкеты и строки отметок
 * множественного вопроса.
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
