import type { ReviewDirection, ReviewRole } from './review.state';

/** Минимальная длина текста отзыва (символов). */
export const REVIEW_TEXT_MIN_LENGTH = 10;

/** Максимальная длина текста отзыва (символов). */
export const REVIEW_TEXT_MAX_LENGTH = 3500;

/**
 * Роль адресата по направлению: студенту адресованы `student_student` и
 * `mentor_student`, ментору — `student_mentor`. Единственное место отображения.
 */
export const RECIPIENT_ROLE: Record<ReviewDirection, ReviewRole> = {
  student_student: 'student',
  mentor_student: 'student',
  student_mentor: 'mentor',
};
