import type {
  Standing,
  StreamProgressRow,
} from '@u7-scl/domain/stream/contract';
import type { StudentSortName } from './student-sort.types';

/** Положения, у которых учёба закончена: в «по последнему занятию» идут в конце. */
const FINISHED: readonly Standing[] = [
  'passed',
  'not_mastered',
  'unfinished',
  'left',
];

/**
 * Сортировка строк потока для сравнения. Строки приходят в порядке домена;
 * «по состоянию» его и оставляет. Сортировка стабильна — равные остаются в
 * порядке домена, входной список не меняется. Читает только положение,
 * процент и активность строки.
 */
export class StudentSort {
  private constructor() {}

  static of(
    rows: readonly StreamProgressRow[],
    sort: StudentSortName,
  ): readonly StreamProgressRow[] {
    switch (sort) {
      case 'standing':
        return rows;
      case 'progress':
        return StudentSort.stable(
          rows,
          (a, b) => b.progress.percent - a.progress.percent,
        );
      case 'activity':
        return StudentSort.stable(rows, StudentSort.byActivity);
    }
  }

  private static stable(
    rows: readonly StreamProgressRow[],
    compare: (a: StreamProgressRow, b: StreamProgressRow) => number,
  ): readonly StreamProgressRow[] {
    return [...rows].sort(compare);
  }

  /** Учащиеся: без активности первые, дальше давнее выше; закончившие — после всех. */
  private static byActivity(
    a: StreamProgressRow,
    b: StreamProgressRow,
  ): number {
    const left = StudentSort.rank(a);
    const right = StudentSort.rank(b);
    if (left === right) return 0;
    return left < right ? -1 : 1;
  }

  /** Меньше — выше в списке. */
  private static rank(row: StreamProgressRow): number {
    if (FINISHED.includes(row.standing)) return Number.POSITIVE_INFINITY;
    return row.lag.hasActivity
      ? -row.lag.hoursSinceLastActivity
      : Number.NEGATIVE_INFINITY;
  }
}
