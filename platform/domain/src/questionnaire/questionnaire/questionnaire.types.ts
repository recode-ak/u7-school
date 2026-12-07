import { F } from 'dmg-core';
import * as v from 'valibot';
import { QuestionnaireStatus } from './questionnaire.state';

// ── Ответ респондента (respondentView) ──

/** Вопрос текущего шага для экрана респондента. */
export const RespondentQuestionSchema = v.object({
  code: v.pipe(v.string(), v.description('Код вопроса')),
  kind: v.pipe(
    v.picklist(['single', 'multiple', 'text']),
    v.description('Вид вопроса: один выбор, несколько или свободный текст'),
  ),
  text: v.pipe(v.string(), v.description('Текст вопроса')),
  options: v.pipe(
    v.array(
      v.object({
        code: v.pipe(v.string(), v.description('Код варианта ответа')),
        label: v.pipe(v.string(), v.description('Текст варианта ответа')),
      }),
    ),
    v.description('Варианты ответа; у текстового вопроса пусто'),
  ),
  index: v.pipe(
    v.number(),
    v.integer(),
    v.description('Позиция вопроса на маршруте анкеты (с 1)'),
  ),
  total: v.pipe(
    v.number(),
    v.integer(),
    v.description('Длина маршрута анкеты'),
  ),
});

export type RespondentQuestion = v.InferOutput<typeof RespondentQuestionSchema>;

/** Анкета глазами респондента: приглашение, текущий вопрос или завершение. */
export const RespondentViewSchema = v.object({
  questionnaireId: v.pipe(
    F.uuid('анкеты'),
    v.description('Идентификатор анкеты'),
  ),
  kind: v.pipe(
    v.picklist(['standard', 'likert']),
    v.description('Вид анкеты: обычная или likert'),
  ),
  status: v.pipe(QuestionnaireStatus, v.description('Статус анкеты')),
  inviteText: v.optional(
    v.pipe(v.string(), v.description('Текст приглашения к анкете')),
  ),
  whyText: v.optional(
    v.pipe(v.string(), v.description('Зачем анкета — пояснение респонденту')),
  ),
  completionText: v.optional(
    v.pipe(
      v.string(),
      v.description('Текст после завершения; только у завершённой анкеты'),
    ),
  ),
  question: v.optional(
    v.pipe(
      RespondentQuestionSchema,
      v.description('Текущий вопрос; только у анкеты в работе'),
    ),
  ),
});

export type RespondentView = v.InferOutput<typeof RespondentViewSchema>;
