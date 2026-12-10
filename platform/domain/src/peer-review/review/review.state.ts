import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';
import { StudentOutcomeSchema } from '../shared/campaign-fields';
import {
  REVIEW_TEXT_MAX_LENGTH,
  REVIEW_TEXT_MIN_LENGTH,
} from './review.constants';

/**
 * Текст отзыва со смыслом для человека (D-119) и человеческими сообщениями
 * проверок. Метки нет: форма показывает тексты замечаний; текст отзыва открыт
 * во внутренних логах (D-124 dmg-core).
 */
export const ReviewTextSchema = v.pipe(
  F.meaning(v.string(), {
    label: 'Отзыв',
    hint: 'Конкретно: что помогло, что можно улучшить',
  }),
  v.minLength(
    REVIEW_TEXT_MIN_LENGTH,
    `Отзыв — от ${REVIEW_TEXT_MIN_LENGTH} символов. Напиши чуть подробнее.`,
  ),
  v.maxLength(
    REVIEW_TEXT_MAX_LENGTH,
    `Спасибо за развёрнутость, но лимит — ${REVIEW_TEXT_MAX_LENGTH} символов. Пожалуйста, сократи отзыв.`,
  ),
);

/**
 * Направление отзыва «кто о ком»: студент о студенте, студент о
 * менторе, ментор о студенте. Пара «ментор о менторе» исключена типом.
 */
export const ReviewDirectionSchema = F.picklist(
  ['student_student', 'student_mentor', 'mentor_student'],
  'направления отзыва: кто о ком',
);

export type ReviewDirection = v.InferOutput<typeof ReviewDirectionSchema>;

/** Роль адресата отзыва: студент или ментор (отбор отзывов «о человеке как о ...»). */
export const ReviewRoleSchema = F.picklist(
  ['student', 'mentor'],
  'роли адресата отзыва',
);

export type ReviewRole = v.InferOutput<typeof ReviewRoleSchema>;

/**
 * Entity отзыва — единственное место структуры состояния. Пара (кампания,
 * автор, адресат) уникальна: повтор перезаписывает `text`. Legacy-записи
 * читаются: нет `updatedAt` → `createdAt` (D-36).
 */
export const ReviewState = v.object({
  ...BaseEntityFields,
  scopeId: F.uuid('скоупа кампании — денормализация для выборок по скоупу'),
  campaignId: F.uuid('кампании отзывов'),
  authorId: F.uuid('автора отзыва'),
  direction: ReviewDirectionSchema,
  authorOutcome: v.pipe(
    v.optional(StudentOutcomeSchema),
    v.description('Снимок исхода автора-студента; у ментора его нет'),
  ),
  recipientId: F.uuid('адресата отзыва'),
  text: v.pipe(
    ReviewTextSchema,
    v.description(
      `Текст отзыва (${REVIEW_TEXT_MIN_LENGTH}–${REVIEW_TEXT_MAX_LENGTH} символов)`,
    ),
  ),
});

export type ReviewState = v.InferOutput<typeof ReviewState>;
