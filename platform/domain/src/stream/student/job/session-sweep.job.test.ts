import { describe, expect, it } from 'bun:test';
import { SESSION_REMINDERS_MINUTES_LEFT } from '../student.types';
import { SessionSweepJobDef } from './session-sweep.job';

// Def Job: обход занятий раз в 2 минуты и при старте. Шаг меньше промежутков
// между порогами (20 → 10 → 0 минут до автозакрытия), поэтому ни одно
// напоминание не пропускается, а опаздывает не больше чем на шаг.

const MINUTE = 60 * 1000;

describe('SessionSweepJobDef', () => {
  it('расписание — раз в 2 минуты, первый прогон при старте', () => {
    expect(SessionSweepJobDef.schedule).toEqual({
      kind: 'interval',
      intervalMs: 2 * MINUTE,
      runAtStart: true,
    });
  });

  it('напоминания — за 20 и за 10 минут до автозакрытия', () => {
    expect(SESSION_REMINDERS_MINUTES_LEFT).toEqual([20, 10]);
  });
});
