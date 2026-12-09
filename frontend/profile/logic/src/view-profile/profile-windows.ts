import { Visible } from '@u7-scl/fe-app';
import { ACHIEVEMENT_KINDS, type AchievementKind } from '@u7-scl/ui';
import type { WindowAction, WindowAvailability } from './profile-windows.types';

/**
 * Окна достижений карточки: какая кнопка открывает окно какого достижения.
 * Кнопка видна, когда достижение есть в данных карточки; нет данных — нет
 * достижения и нет кнопки. Новый вид в `ACHIEVEMENT_KINDS` без строки здесь —
 * ошибка типов.
 *
 * @see ./profile.scode.test.ts
 */
export class ProfileWindows {
  private static readonly ACTIONS: Readonly<
    Record<AchievementKind, WindowAction>
  > = {
    student: 'study',
    mentor: 'mentoring',
    author: 'authoring',
  };

  private constructor() {}

  /** Доступность кнопок окон по имени действия карточки. */
  static availability(): Readonly<Record<WindowAction, WindowAvailability>> {
    const byAction: Partial<Record<WindowAction, WindowAvailability>> = {};
    for (const kind of ACHIEVEMENT_KINDS) {
      byAction[ProfileWindows.ACTIONS[kind]] = ({ data }) =>
        Visible.when(data.achievements.includes(kind));
    }
    // Ключи — значения `ACTIONS`, полный по `AchievementKind`: пропуска нет.
    return byAction as Record<WindowAction, WindowAvailability>;
  }
}
