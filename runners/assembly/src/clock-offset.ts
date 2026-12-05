/**
 * Сдвиг часов процесса вперёд. Им пользуется только тестовый мир dev-режима
 * (`/clock`): проверить таймеры и сроки без ожидания. В проде сдвиг всегда 0.
 * Назад нельзя: записанные моменты оказались бы в будущем.
 */
export class ClockOffset {
  #ms = 0;

  /** Текущий сдвиг, мс. */
  get ms(): number {
    return this.#ms;
  }

  /** Переводит часы вперёд на `ms`. */
  advance(ms: number): void {
    if (!Number.isFinite(ms) || ms < 0) {
      throw new Error(`Часы переводятся только вперёд: ${ms}`);
    }
    this.#ms += ms;
  }

  /** Убирает сдвиг — для тестов. */
  reset(): void {
    this.#ms = 0;
  }
}

/** Сдвиг часов процесса, который читает `now()`. */
export const clockOffset = new ClockOffset();
