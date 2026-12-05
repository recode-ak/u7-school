import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ClockOffset } from '@u7-scl/assembly';
import { DevClock } from './dev-clock';

const MIN = 60_000;

describe('DevClock', () => {
  let dir: string;
  let worldFile: string;
  let offset: ClockOffset;

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'dev-clock-'));
    worldFile = path.join(dir, 'world.json');
    writeFileSync(worldFile, JSON.stringify({ name: 'w', hash: 'h' }));
    offset = new ClockOffset();
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const saved = () => JSON.parse(readFileSync(worldFile, 'utf-8'));

  test('мира нет — часов нет: настоящие данные не сдвигаются', () => {
    rmSync(worldFile);
    expect(DevClock.load(worldFile, offset)).toBeNull();
  });

  test('при загрузке применяет сохранённый сдвиг мира', () => {
    writeFileSync(
      worldFile,
      JSON.stringify({ name: 'w', hash: 'h', clockOffsetMs: 46 * MIN }),
    );
    DevClock.load(worldFile, offset);
    expect(offset.ms).toBe(46 * MIN);
  });

  test('/clock +46m переводит часы и сохраняет сдвиг в мире', () => {
    const clock = DevClock.load(worldFile, offset);
    const reply = clock?.handleCommand('/clock +46m');
    expect(reply).toContain('+46 мин');
    expect(offset.ms).toBe(46 * MIN);
    expect(saved()).toEqual({ name: 'w', hash: 'h', clockOffsetMs: 46 * MIN });
  });

  test('сдвиги копятся; часы и дни', () => {
    const clock = DevClock.load(worldFile, offset);
    clock?.handleCommand('/clock +10m');
    clock?.handleCommand('/clock +3h');
    const reply = clock?.handleCommand('/clock +1d');
    expect(offset.ms).toBe(10 * MIN + 3 * 60 * MIN + 24 * 60 * MIN);
    expect(reply).toContain('+1 д 3 ч 10 мин');
    expect(saved().clockOffsetMs).toBe(offset.ms);
  });

  test('/clock без аргумента — текущий сдвиг, часы не меняются', () => {
    const clock = DevClock.load(worldFile, offset);
    expect(clock?.handleCommand('/clock')).toContain('сдвига нет');
    expect(offset.ms).toBe(0);
  });

  test('назад и непонятный аргумент — подсказка, сдвиг прежний', () => {
    const clock = DevClock.load(worldFile, offset);
    for (const text of ['/clock -5m', '/clock 46', '/clock +46x']) {
      expect(clock?.handleCommand(text)).toContain('/clock +46m');
    }
    expect(offset.ms).toBe(0);
    expect(saved().clockOffsetMs).toBeUndefined();
  });

  test('не команда часов — null, проходит дальше', () => {
    const clock = DevClock.load(worldFile, offset);
    expect(clock?.handleCommand('/persona dev')).toBeNull();
    expect(clock?.handleCommand('/clockwork')).toBeNull();
    expect(clock?.handleCommand('привет')).toBeNull();
  });
});
