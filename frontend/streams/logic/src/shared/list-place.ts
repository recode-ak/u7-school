import type { ProgramPlaceData } from '@u7-scl/ui';

/**
 * Место уровня программы в списке родителя: позиция «i/N» и соседи — адрес
 * листания на тот же экран. У края списка соседа нет.
 */
export class ListPlace {
  private constructor() {}

  /** Место элемента `index` в списке `ids`; `ids[index]` — сам элемент. */
  static of(ids: readonly string[], index: number): ProgramPlaceData {
    const prev = ids[index - 1];
    const next = ids[index + 1];
    return {
      position: { index, total: ids.length },
      ...(prev === undefined ? {} : { prevId: prev }),
      ...(next === undefined ? {} : { nextId: next }),
    };
  }
}
