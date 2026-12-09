import { ACHIEVEMENT_KINDS, type AchievementKind } from '@u7-scl/ui';
import type { AchievementSources } from './profile-achievements.types';

/**
 * Достижения карточки по источникам: какой вид чем заработан. Порядок — набор
 * `ACHIEVEMENT_KINDS`, а не порядок нахождения; автором делают курсы или
 * модули. Новый вид — строка в `EARNED`.
 */
export class ProfileAchievements {
  private static readonly EARNED: Readonly<
    Record<AchievementKind, (sources: AchievementSources) => boolean>
  > = {
    student: (sources) => sources.student,
    mentor: (sources) => sources.mentor,
    author: (sources) => sources.courses || sources.modules,
  };

  private constructor() {}

  /** Заработанные виды в порядке набора. */
  static of(sources: AchievementSources): AchievementKind[] {
    return ACHIEVEMENT_KINDS.filter((kind) =>
      ProfileAchievements.EARNED[kind](sources),
    );
  }
}
