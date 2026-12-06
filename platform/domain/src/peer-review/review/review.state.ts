import { BaseEntityFields, F } from 'dmg-core';
import * as v from 'valibot';
import { StudentOutcomeSchema } from '../shared/campaign-fields';
import {
  REVIEW_TEXT_MAX_LENGTH,
  REVIEW_TEXT_MIN_LENGTH,
} from './review.constants';

/**
 * Текст отзыва со смыслом для человека (D-119) и человеческими сообщениями
 * проверок. Метки `F.sensitive` нет: маску oplog ставит поле state, а форма
 * без метки показывает человеку тексты замечаний.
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
 * Направление отзыва «кто о ком» (ФР-4): студент о студенте, студент о
 * менторе, ментор о студенте. Пара «ментор о менторе» исключена типом.
 */
export const ReviewDirectionSchema = F.picklist(
  ['student_student', 'student_mentor', 'mentor_student'],
  'направления отзыва: кто о ком',
);

export type ReviewDirection = v.InferOutput<typeof ReviewDirectionSchema>;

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
  text: F.sensitive(
    v.pipe(
      ReviewTextSchema,
      v.description(
        `Текст отзыва (${REVIEW_TEXT_MIN_LENGTH}–${REVIEW_TEXT_MAX_LENGTH} символов)`,
      ),
    ),
  ),
});

export type ReviewState = v.InferOutput<typeof ReviewState>;
