import { JobDef } from 'dmg-core';
import { StudentArDef } from '../student.ar';
import { StudentEvents } from '../student.events';
import { MINUTE_MS } from '../student.types';

/**
 * Минутный обход открытых занятий: напоминания перед автозакрытием и закрытие
 * по таймеру бездействия. Что пора сделать с занятием, решает
 * `StudentAr.tickSession`; Job отбирает записи с открытым занятием.
 */
export const SessionSweepJobDef = JobDef.define({
  name: 'sessionSweep',
  label: 'Мониторинг занятий',
  description:
    'Раз в минуту проверяет открытые занятия: напоминает студенту перед автозакрытием и закрывает занятие по таймеру бездействия.',
  schedule: { kind: 'interval', intervalMs: MINUTE_MS, runAtStart: true },
  scans: [StudentArDef],
  emits: [StudentEvents.sessionReminder, StudentEvents.sessionTimedOut],
});
