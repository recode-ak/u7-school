import type { AchievementKind } from '@u7-scl/ui';
import type { Availability } from 'dmg-ui';

/** Действие карточки, которое открывает окно достижения. */
export type WindowAction = 'study' | 'mentoring' | 'authoring';

/** Доступность кнопки другого окна по данным окна: достижения человека, кроме своего. */
export type SwitchAvailability = (input: {
  readonly data: { readonly otherAchievements?: readonly AchievementKind[] };
}) => Availability;

/** Доступность кнопки окна по данным карточки. */
export type WindowAvailability = (input: {
  readonly data: { readonly achievements: readonly AchievementKind[] };
}) => Availability;
