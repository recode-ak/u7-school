import { DeterministicId } from '../deterministic-id';

/**
 * Id круга пересмотра выпускников (В7): один агрегат на школу — id выводится из
 * id школы (`DeterministicId`), вторая попытка создать круг при гонке двух
 * первых прогонов — конфликт версии, а не дубль. Не класс: у него только
 * статический член (`noStaticOnlyClass`).
 */
export const GroupReviewId = {
  /** Id круга школы: та же школа — тот же id, другая школа — другой. */
  of(schoolId: string): string {
    return new DeterministicId(`group-review:${schoolId}`).uuid();
  },
};
