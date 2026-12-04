/**
 * Выборка длительностей (мс): медиана для карточки студента и для начала
 * восстановленного занятия. Неизменяема; порядок входа не важен.
 */
export class DurationSample {
  constructor(private readonly values: readonly number[]) {}

  /** Медиана: средняя из двух центральных у чётной выборки; пустая — `undefined`. */
  median(): number | undefined {
    const sorted = [...this.values].sort((a, b) => a - b);
    if (sorted.length === 0) return undefined;
    const mid = Math.floor(sorted.length / 2);
    const high = sorted[mid];
    if (high === undefined) return undefined;
    if (sorted.length % 2 === 1) return high;
    const low = sorted[mid - 1];
    return low === undefined ? high : (low + high) / 2;
  }
}
