import * as v from 'valibot';
import { ACHIEVEMENT_KINDS } from './achievement-data';

/**
 * Достижения человека, кроме того, что показывает окно: по ним в окне кнопки
 * остальных окон. Своего достижения окно не называет; других нет — поля нет.
 */
export const OtherAchievementsVo = v.pipe(
  v.optional(v.array(v.picklist(ACHIEVEMENT_KINDS))),
  v.description('Остальные достижения человека; других нет — нет'),
);
