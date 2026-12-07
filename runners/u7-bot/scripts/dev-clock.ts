import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { ClockOffset } from '@u7-scl/assembly';
import type { LocalZone } from '@u7-scl/kernel';
import type { Timestamp } from 'dmg-core';

const MIN = 60_000;
const DAY = 24 * 60 * MIN;
const UNIT_MS: Readonly<Record<string, number>> = {
  m: MIN,
  h: 60 * MIN,
  d: DAY,
};
const SHIFT_RE = /^\+(\d+)([mhd])$/;
const TIME_RE = /^(\d{2}):(\d{2})$/;
const DATE_RE = /^(\d{2})\.(\d{2})(?:\.(\d{4}))?$/;
const HELP = [
  'Перевести часы мира вперёд: /clock +46m, /clock +3h, /clock +1d.',
  'Поставить время школы: /clock 00:00 (ближайшие), /clock 10.12 09:00, /clock 10.12.2026 09:00.',
  'Назад нельзя: записи окажутся в будущем; вернуть время — пересев мира.',
  'После перевода задания, чей срок прошёл, догоняются одним прогоном за несколько секунд.',
].join('\n');

/** Зависимости часов мира. */
export type DevClockDeps = {
  /** Зона школы: в ней задаются и показываются дата и время. */
  readonly zone: LocalZone;
  /** Перевзвод заданий после перевода; `before` — момент мира до перевода. */
  readonly onJump: (before: Timestamp) => void;
  /** Системные часы без сдвига; по умолчанию `Date.now` — для тестов. */
  readonly systemNow?: () => Timestamp;
};

/** Цель перевода: момент мира или текст отказа. */
type Target = { readonly at: Timestamp } | { readonly reply: string };

/**
 * Часы тестового мира dev-режима: `/clock +46m` или `/clock 00:00` переводит
 * время бота вперёд прямо в чате, без перезапуска, — таймеры занятий, окна
 * кампаний, сроки. После перевода зовёт перевзвод заданий (`onJump`).
 *
 * Сдвиг — свойство мира: он лежит в `world.json` и переживает перезапуск
 * с `KEEP_WORLD=1`, а пересев мира его обнуляет. Без `world.json` часов нет —
 * так настоящие данные не получают записей из будущего.
 */
export class DevClock {
  private readonly systemNow: () => Timestamp;

  private constructor(
    private readonly worldFile: string,
    private readonly offset: ClockOffset,
    private readonly deps: DevClockDeps,
  ) {
    this.systemNow = deps.systemNow ?? Date.now;
  }

  /** Часы мира с сохранённым сдвигом; `null` — каталог данных не тестовый мир. */
  static load(
    worldFile: string,
    offset: ClockOffset,
    deps: DevClockDeps,
  ): DevClock | null {
    if (!existsSync(worldFile)) return null;
    const clock = new DevClock(worldFile, offset, deps);
    const saved = clock.readWorld().clockOffsetMs;
    if (typeof saved === 'number' && saved > offset.ms) {
      offset.advance(saved - offset.ms);
    }
    return clock;
  }

  /** Строка для лога и ответа: сдвиг и текущее время школы. */
  statusText(): string {
    const shift =
      this.offset.ms === 0
        ? 'сдвига нет'
        : `сдвиг ${DevClock.format(this.offset.ms)}`;
    const now = this.now();
    const { zone } = this.deps;
    return `🕰 Часы мира: ${shift}, сейчас ${zone.formatDate(now)} ${zone.formatTime(now)}.`;
  }

  /**
   * `/clock +N(m|h|d)`, `/clock чч:мм`, `/clock дд.мм[.гггг] чч:мм` — перевод
   * часов; без аргумента — состояние и подсказка.
   * `null` — текст не команда часов: пропустить в обычную обработку.
   */
  handleCommand(text: string): string | null {
    const [command, ...args] = text.trim().split(/\s+/);
    if (command !== '/clock') return null;
    if (args.length === 0) return `${this.statusText()}\n${HELP}`;
    const target = this.target(args);
    if ('reply' in target) return target.reply;
    const before = this.now();
    this.offset.advance(target.at - before);
    this.writeWorld({ ...this.readWorld(), clockOffsetMs: this.offset.ms });
    this.deps.onJump(before);
    return this.statusText();
  }

  /** Момент мира, куда переводить, по аргументам команды. */
  private target(args: readonly string[]): Target {
    const now = this.now();
    const invalid = { reply: `Не понял «${args.join(' ')}». ${HELP}` };
    const [first = '', second] = args;
    if (args.length === 1) {
      const shift = SHIFT_RE.exec(first);
      const unit = shift ? UNIT_MS[shift[2] ?? ''] : undefined;
      if (shift && unit !== undefined) {
        return { at: now + Number(shift[1]) * unit };
      }
      // Только время — ближайшее такое: сегодня, а если прошло — завтра
      const time = TIME_RE.exec(first);
      if (!time) return invalid;
      const today = this.atLocal(this.deps.zone.dayOf(now), first);
      if (today === undefined) return invalid;
      if (today > now) return { at: today };
      const tomorrow = this.atLocal(this.deps.zone.dayOf(now + DAY), first);
      return tomorrow === undefined ? invalid : { at: tomorrow };
    }
    const date = DATE_RE.exec(first);
    if (args.length !== 2 || !date || !TIME_RE.test(second ?? '')) {
      return invalid;
    }
    const [, day, month, year = this.deps.zone.dayOf(now).slice(0, 4)] = date;
    const at = this.atLocal(`${year}-${month}-${day}`, second ?? '');
    if (at === undefined) return invalid;
    if (at <= now) {
      return {
        reply: `${args.join(' ')} — уже прошло: ${this.statusText()} Назад нельзя.`,
      };
    }
    return { at };
  }

  /** Местные день `YYYY-MM-DD` и время `чч:мм` школы → момент; несуществующее — `undefined`. */
  private atLocal(day: string, time: string): Timestamp | undefined {
    return this.deps.zone.parseLocal(`${day}T${time}`);
  }

  /** Текущий момент мира: системные часы со сдвигом. */
  private now(): Timestamp {
    return this.systemNow() + this.offset.ms;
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
