import type { AchievementKind } from '@u7-scl/ui';

/**
 * Слова достижений профиля — одно место на карточку и уведомление. Новый вид
 * без слова — ошибка типов.
 */
export class AchievementWords {
  private static readonly WORDS: Readonly<Record<AchievementKind, string>> = {
    student: '🎓 студент',
    mentor: '🧑‍🏫 ментор',
    author: '✍️ автор',
  };

  private constructor() {}

  /** Слова видов достижений в заданном порядке. */
  static of(kinds: readonly AchievementKind[]): string[] {
    return kinds.map((kind) => AchievementWords.WORDS[kind]);
  }
}
