import { ACHIEVEMENT_KINDS, type AchievementKind } from '@u7-scl/ui';
import type {
  SwitchAvailability,
  WindowAction,
  WindowAvailability,
} from './profile-windows.types';
import { Visible } from './visible';

/**
 * Окна достижений карточки: какая кнопка открывает окно какого достижения.
 * Кнопка видна, когда достижение есть в сводке участия карточки; нет
 * данных — нет достижения и нет кнопки. Новый вид в `ACHIEVEMENT_KINDS` без строки здесь —
 * ошибка типов. Внутри окна те же действия ведут к остальным окнам.
 *
 * @see ../../profile/logic/src/view-profile/profile.scode.test.ts
 * @see ../../profile/logic/src/view-profile/profile-windows.test.ts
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
        Visible.when(data.participation[kind] !== undefined);
    }
    // Ключи — значения `ACTIONS`, полный по `AchievementKind`: пропуска нет.
    return byAction as Record<WindowAction, WindowAvailability>;
  }

  /**
   * Кнопки остальных окон внутри окна `self`: видны, когда достижение названо
   * в `otherAchievements`. Своего окна среди них нет.
   */
  static switches(
    self: AchievementKind,
  ): Partial<Record<WindowAction, SwitchAvailability>> {
    const byAction: Partial<Record<WindowAction, SwitchAvailability>> = {};
    for (const kind of ACHIEVEMENT_KINDS) {
      if (kind === self) continue;
      byAction[ProfileWindows.ACTIONS[kind]] = ({ data }) =>
        Visible.when(data.otherAchievements?.includes(kind) ?? false);
    }
    return byAction;
  }
}
