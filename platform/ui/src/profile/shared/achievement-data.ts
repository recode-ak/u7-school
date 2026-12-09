/**
 * Виды достижений профиля в порядке показа. Набор открытый: новый вид —
 * значение здесь, его слово в представлении и источник в коде профиля.
 */
export const ACHIEVEMENT_KINDS = ['student', 'mentor', 'author'] as const;

/** Вид достижения профиля. */
export type AchievementKind = (typeof ACHIEVEMENT_KINDS)[number];
