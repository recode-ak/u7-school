/** Настройки отсева повторов: окно и предел памяти в миллисекундах и записях, часы — для теста. */
export type RepeatSignalsSpec = {
  /** Окно отсева в миллисекундах; нет — `REPEAT_WINDOW_MS`. */
  readonly windowMs?: number;
  /** Сколько пар (вид, участник) помнить; нет — `REPEAT_LIMIT`. */
  readonly limit?: number;
  /** Текущее время в миллисекундах; нет — `Date.now`. */
  readonly now?: () => number;
};
