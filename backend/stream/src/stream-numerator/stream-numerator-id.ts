import { DeterministicId } from '../deterministic-id';

/**
 * Id нумератора потоков школы (Ф7а, В1): один агрегат на школу — id выводится из
 * id школы (`DeterministicId`), вторая первая выдача при гонке — конфликт
 * версии, а не дубль. Не класс: у него только статический член
 * (`noStaticOnlyClass`).
 */
export const StreamNumeratorId = {
  /** Id нумератора школы: та же школа — тот же id, другая школа — другой. */
  of(schoolId: string): string {
    return new DeterministicId(`stream-numerator:${schoolId}`).uuid();
  },
};
