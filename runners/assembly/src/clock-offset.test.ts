import { afterEach, describe, expect, test } from 'bun:test';
import { ClockOffset, clockOffset } from './clock-offset';
import { now } from './now';

describe('ClockOffset', () => {
  afterEach(() => clockOffset.reset());

  test('по умолчанию сдвига нет', () => {
    expect(new ClockOffset().ms).toBe(0);
  });

  test('advance сдвигает вперёд и копится', () => {
    const offset = new ClockOffset();
    offset.advance(60_000);
    offset.advance(30_000);
    expect(offset.ms).toBe(90_000);
  });

  test('назад и нечисло — отказ, сдвиг прежний', () => {
    const offset = new ClockOffset();
    offset.advance(1000);
    expect(() => offset.advance(-1)).toThrow('только вперёд');
    expect(() => offset.advance(Number.NaN)).toThrow('только вперёд');
    expect(offset.ms).toBe(1000);
  });

  test('now() процесса учитывает общий сдвиг', () => {
    const before = Date.now();
    clockOffset.advance(3_600_000);
    expect(now().getTime()).toBeGreaterThanOrEqual(before + 3_600_000);
    clockOffset.reset();
    expect(now().getTime()).toBeLessThan(before + 3_600_000);
  });
});
