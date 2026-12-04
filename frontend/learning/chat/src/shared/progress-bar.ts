/** Ширина полосы в клетках. */
const WIDTH = 10;

/** Закрашенная клетка полосы. */
const FILLED = '█';

/** Пустая клетка полосы. */
const EMPTY = '░';

/**
 * Полоса прогресса в беседе: «[██████░░░░] 6/10». Прогресс больше итога и
 * отрицательные числа — не ошибка, а устаревший снимок или правка данных:
 * полоса и подпись ограничены итогом, поэтому `repeat` не получает
 * отрицательное число.
 */
export class ProgressBar {
  private constructor(
    private readonly completed: number,
    private readonly total: number,
  ) {}

  /** Полоса по пройденному и общему числу шагов. */
  static of(completed: number, total: number): ProgressBar {
    const safeTotal = Math.max(0, total);
    return new ProgressBar(
      Math.min(Math.max(0, completed), safeTotal),
      safeTotal,
    );
  }

  /** Полоса и подпись: закрашено `round(completed/total*10)` клеток. */
  get text(): string {
    const filled =
      this.total === 0 ? 0 : Math.round((this.completed / this.total) * WIDTH);
    return `[${FILLED.repeat(filled)}${EMPTY.repeat(WIDTH - filled)}] ${this.completed}/${this.total}`;
  }

  /** Пройдено в процентах от итога, с округлением; итог 0 — 0. */
  get percent(): number {
    return this.total === 0
      ? 0
      : Math.round((this.completed / this.total) * 100);
  }
}
