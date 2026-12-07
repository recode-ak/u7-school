import { JobDef } from 'dmg-core';
import { StudentArDef } from '../student.ar';
import { StudentEvents } from '../student.events';
import { MINUTE_MS, SWEEP_INTERVAL_MINUTES } from '../student.types';

/**
 * Обход открытых занятий раз в 2 минуты: напоминания перед автозакрытием
 * и закрытие по таймеру бездействия. Шаг меньше промежутков между порогами
 * (20 → 10 → 0 минут), поэтому напоминание не пропускается и опаздывает
 * не больше чем на шаг. Что пора сделать с занятием, решает
 * `StudentAr.tickSession`; Job отбирает записи с открытым занятием.
 */
export const SessionSweepJobDef = JobDef.define({
  name: 'sessionSweep',
  label: 'Мониторинг занятий',
  description:
    'Раз в 2 минуты проверяет открытые занятия: напоминает студенту перед автозакрытием и закрывает занятие по таймеру бездействия.',
  schedule: {
    kind: 'interval',
    intervalMs: SWEEP_INTERVAL_MINUTES * MINUTE_MS,
    runAtStart: true,
  },
  scans: [StudentArDef],
  emits: [StudentEvents.sessionReminder, StudentEvents.sessionTimedOut],
});
