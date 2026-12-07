import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ClockOffset } from '@u7-scl/assembly';
import { LocalZone } from '@u7-scl/kernel';
import { DevClock } from './dev-clock';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
/** Зона школы: Уральск, UTC+5 круглый год. */
const ZONE = LocalZone.of('Asia/Oral');
/** «Сейчас» процесса в тестах: 08.12.2026 15:30:20 по школе (10:30:20 UTC). */
const SYSTEM_NOW = Date.UTC(2026, 11, 8, 10, 30, 20);

describe('DevClock', () => {
  let dir: string;
  let worldFile: string;
  let offset: ClockOffset;
  /** Моменты «до перевода», с которыми часы звали перевзвод заданий. */
  let jumps: number[];
  const load = () =>
    DevClock.load(worldFile, offset, {
      zone: ZONE,
      onJump: (before) => jumps.push(before),
      systemNow: () => SYSTEM_NOW,
    });

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'dev-clock-'));
    worldFile = path.join(dir, 'world.json');
    writeFileSync(worldFile, JSON.stringify({ name: 'w', hash: 'h' }));
    offset = new ClockOffset();
    jumps = [];
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const saved = () => JSON.parse(readFileSync(worldFile, 'utf-8'));

  test('мира нет — часов нет: настоящие данные не сдвигаются', () => {
    rmSync(worldFile);
    expect(load()).toBeNull();
  });

  test('при загрузке применяет сохранённый сдвиг мира', () => {
    writeFileSync(
      worldFile,
      JSON.stringify({ name: 'w', hash: 'h', clockOffsetMs: 46 * MIN }),
    );
    load();
    expect(offset.ms).toBe(46 * MIN);
  });

  test('/clock +46m переводит часы и сохраняет сдвиг в мире', () => {
    const clock = load();
    const reply = clock?.handleCommand('/clock +46m');
    expect(reply).toContain('+46 мин');
    expect(offset.ms).toBe(46 * MIN);
    expect(saved()).toEqual({ name: 'w', hash: 'h', clockOffsetMs: 46 * MIN });
  });

  test('сдвиги копятся; часы и дни', () => {
    const clock = load();
    clock?.handleCommand('/clock +10m');
    clock?.handleCommand('/clock +3h');
    const reply = clock?.handleCommand('/clock +1d');
    expect(offset.ms).toBe(10 * MIN + 3 * 60 * MIN + 24 * 60 * MIN);
    expect(reply).toContain('+1 д 3 ч 10 мин');
    expect(saved().clockOffsetMs).toBe(offset.ms);
  });

  test('/clock без аргумента — текущий сдвиг, часы не меняются', () => {
    const clock = load();
    expect(clock?.handleCommand('/clock')).toContain('сдвига нет');
    expect(offset.ms).toBe(0);
  });

  test('назад и непонятный аргумент — подсказка, сдвиг прежний', () => {
    const clock = load();
    for (const text of ['/clock -5m', '/clock 46', '/clock +46x']) {
      expect(clock?.handleCommand(text)).toContain('/clock +46m');
    }
    expect(offset.ms).toBe(0);
    expect(saved().clockOffsetMs).toBeUndefined();
  });

  test('после перевода зовёт перевзвод заданий с моментом до перевода', () => {
    const clock = load();
    clock?.handleCommand('/clock +1d');
    clock?.handleCommand('/clock +3h');
    expect(jumps).toEqual([SYSTEM_NOW, SYSTEM_NOW + DAY]);
  });

  test('ответ на перевод — текущее время школы, без пояснений', () => {
    const reply = load()?.handleCommand('/clock +1d');
    expect(reply).toBe(
      '🕰 Часы мира: сдвиг +1 д, сейчас 09.12.2026 15:30 (UTC+5).',
    );
  });

  test('/clock 00:00 — ближайшие 00:00 по школе', () => {
    const clock = load();
    const reply = clock?.handleCommand('/clock 00:00');
    expect(SYSTEM_NOW + offset.ms).toBe(Date.UTC(2026, 11, 8, 19, 0));
    expect(reply).toContain('сейчас 09.12.2026 00:00 (UTC+5)');
    expect(saved().clockOffsetMs).toBe(offset.ms);
    expect(jumps).toEqual([SYSTEM_NOW]);
  });

  test('/clock 18:00 — ещё сегодня, если время не прошло', () => {
    load()?.handleCommand('/clock 18:00');
    expect(SYSTEM_NOW + offset.ms).toBe(Date.UTC(2026, 11, 8, 13, 0));
  });

  test('/clock 15:00 — уже прошло сегодня: завтра', () => {
    load()?.handleCommand('/clock 15:00');
    expect(SYSTEM_NOW + offset.ms).toBe(Date.UTC(2026, 11, 9, 10, 0));
  });

  test('/clock 10.12 09:00 и /clock 01.01.2027 00:00 — дата и время по школе', () => {
    const clock = load();
    clock?.handleCommand('/clock 10.12 09:00');
    expect(SYSTEM_NOW + offset.ms).toBe(Date.UTC(2026, 11, 10, 4, 0));
    clock?.handleCommand('/clock 01.01.2027 00:00');
    expect(SYSTEM_NOW + offset.ms).toBe(Date.UTC(2026, 11, 31, 19, 0));
  });

  test('дата в прошлом мира — отказ, часы и задания не трогаются', () => {
    const clock = load();
    clock?.handleCommand('/clock +2d');
    jumps = [];
    for (const text of ['/clock 09.12 10:00', '/clock 01.12.2026 00:00']) {
      expect(clock?.handleCommand(text)).toContain('уже прошло');
    }
    expect(offset.ms).toBe(2 * DAY);
    expect(jumps).toEqual([]);
  });

  test('несуществующие дата и время — подсказка', () => {
    const clock = load();
    for (const text of ['/clock 25:00', '/clock 31.02 10:00', '/clock 10.12']) {
      expect(clock?.handleCommand(text)).toContain('/clock 00:00');
    }
    expect(offset.ms).toBe(0);
  });

  test('не команда часов — null, проходит дальше', () => {
    const clock = load();
    expect(clock?.handleCommand('/persona dev')).toBeNull();
    expect(clock?.handleCommand('/clockwork')).toBeNull();
    expect(clock?.handleCommand('привет')).toBeNull();
  });
});
