import type { AchievementKind } from '@u7-scl/ui';
import type { Availability } from 'dmg-ui';

/** Действие карточки, которое открывает окно достижения. */
export type WindowAction = 'study' | 'mentoring' | 'authoring';

/** Доступность кнопки окна по данным карточки. */
export type WindowAvailability = (input: {
  readonly data: { readonly achievements: readonly AchievementKind[] };
}) => Availability;
