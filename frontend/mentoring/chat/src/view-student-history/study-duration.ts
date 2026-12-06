/** Минут в часе. */
const MINUTES_PER_HOUR = 60;

/** Миллисекунд в минуте. */
const MS_PER_MINUTE = 60 * 1000;

/** Время на шаг словами: «20 мин.», «1 ч 05 мин.»; меньше минуты — «1 мин.». */
export class StudyDuration {
  private constructor() {}

  static of(ms: number): string {
    const minutes = Math.max(1, Math.round(ms / MS_PER_MINUTE));
    if (minutes < MINUTES_PER_HOUR) return `${minutes} мин.`;
    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    const rest = String(minutes % MINUTES_PER_HOUR).padStart(2, '0');
    return `${hours} ч ${rest} мин.`;
  }
}
