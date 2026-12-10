import type { ReviewDirection, ReviewRole } from './review.state';

/** Минимальная длина текста отзыва (символов). */
export const REVIEW_TEXT_MIN_LENGTH = 10;

/** Максимальная длина текста отзыва (символов). */
export const REVIEW_TEXT_MAX_LENGTH = 3500;

/** Единственное место отображения направления в роль адресата. */
export const RECIPIENT_ROLE: Record<ReviewDirection, ReviewRole> = {
  student_student: 'student',
  mentor_student: 'student',
  student_mentor: 'mentor',
};

/** Единственное место отображения направления в роль автора. */
export const AUTHOR_ROLE: Record<ReviewDirection, ReviewRole> = {
  student_student: 'student',
  mentor_student: 'mentor',
  student_mentor: 'student',
};
