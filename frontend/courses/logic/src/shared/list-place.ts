import type { PlaceData, PositionData } from '@u7-scl/ui';

/**
 * Место уровня в списке родителя: позиция «i/N» и соседи — адрес листания
 * на тот же экран. У края списка соседа нет.
 */
export class ListPlace {
  private constructor() {}

  /** Место элемента `index` в списке `ids`; `ids[index]` — сам элемент. */
  static of(ids: readonly string[], index: number): PlaceData {
    const prev = ids[index - 1];
    const next = ids[index + 1];
    return {
      position: { index, total: ids.length },
      ...(prev === undefined ? {} : { prevId: prev }),
      ...(next === undefined ? {} : { nextId: next }),
    };
  }

  /** Позиция в списке родителя без адресов соседей: листания нет. */
  static position(index: number, total: number): PositionData {
    return { index, total };
  }
}
