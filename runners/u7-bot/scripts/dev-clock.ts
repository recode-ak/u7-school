import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { ClockOffset } from '@u7-scl/assembly';

const MIN = 60_000;
const UNIT_MS: Readonly<Record<string, number>> = {
  m: MIN,
  h: 60 * MIN,
  d: 24 * 60 * MIN,
};
const HELP = [
  'Перевести часы мира вперёд: /clock +46m, /clock +3h, /clock +1d. Назад нельзя: записи окажутся в будущем; вернуть время — пересев мира.',
  'Задания увидят новое время на своём следующем прогоне: его таймер идёт по реальному времени, перевод часов прогон не приближает.',
].join('\n');

/**
 * Часы тестового мира dev-режима: `/clock +46m` переводит время бота вперёд
 * прямо в чате, без перезапуска, — таймеры занятий, окна кампаний, сроки.
 *
 * Сдвиг — свойство мира: он лежит в `world.json` и переживает перезапуск
 * с `KEEP_WORLD=1`, а пересев мира его обнуляет. Без `world.json` часов нет —
 * так настоящие данные не получают записей из будущего.
 */
export class DevClock {
  private constructor(
    private readonly worldFile: string,
    private readonly offset: ClockOffset,
  ) {}

  /** Часы мира с сохранённым сдвигом; `null` — каталог данных не тестовый мир. */
  static load(worldFile: string, offset: ClockOffset): DevClock | null {
    if (!existsSync(worldFile)) return null;
    const clock = new DevClock(worldFile, offset);
    const saved = clock.readWorld().clockOffsetMs;
    if (typeof saved === 'number' && saved > offset.ms) {
      offset.advance(saved - offset.ms);
    }
    return clock;
  }

  /** Строка для лога и приветствия dev-режима. */
  statusText(): string {
    const shift =
      this.offset.ms === 0
        ? 'сдвига нет'
        : `сдвиг ${DevClock.format(this.offset.ms)}`;
    const at = new Date(Date.now() + this.offset.ms).toLocaleString('ru-RU');
    return `🕰 Часы мира: ${shift}, сейчас ${at}.`;
  }

  /**
   * `/clock [+N(m|h|d)]` — перевод часов; без аргумента — состояние.
   * `null` — текст не команда часов: пропустить в обычную обработку.
   */
  handleCommand(text: string): string | null {
    const [command, arg, ...rest] = text.trim().split(/\s+/);
    if (command !== '/clock') return null;
    if (arg === undefined) return `${this.statusText()}\n${HELP}`;
    const match = /^\+(\d+)([mhd])$/.exec(arg);
    const unit = match ? UNIT_MS[match[2] ?? ''] : undefined;
    if (!match || unit === undefined || rest.length > 0) {
      return `Не понял «${arg}». ${HELP}`;
    }
    this.offset.advance(Number(match[1]) * unit);
    this.writeWorld({ ...this.readWorld(), clockOffsetMs: this.offset.ms });
    return this.statusText();
  }

  /** `+1 д 3 ч 10 мин` — сдвиг крупными единицами. */
  private static format(ms: number): string {
    const minutes = Math.floor(ms / MIN);
    const parts = [
      [Math.floor(minutes / 1440), 'д'],
      [Math.floor((minutes % 1440) / 60), 'ч'],
      [minutes % 60, 'мин'],
    ] as const;
    const text = parts
      .filter(([n]) => n > 0)
      .map(([n, unit]) => `${n} ${unit}`)
      .join(' ');
    return `+${text || '0 мин'}`;
  }

  private readWorld(): Record<string, unknown> {
    return JSON.parse(readFileSync(this.worldFile, 'utf-8'));
  }

  private writeWorld(world: Record<string, unknown>): void {
    writeFileSync(this.worldFile, `${JSON.stringify(world, null, 2)}\n`);
  }
}
