import { JobDef } from 'dmg-core';
import { INTERVAL_MS, QuestionnaireArDef } from '../questionnaire.ar';
import { QuestionnaireEvents } from '../questionnaire.events';

export {
  INTERVAL_MS,
  INVITE_AFTER_HOURS,
  INVITE_AFTER_IDLE_MS,
  REINVITE_AFTER_DAYS,
  REINVITE_AFTER_IDLE_MS,
} from '../questionnaire.ar';

/**
 * Напоминания о незавершённых анкетах: через сутки и через неделю простоя —
 * приглашение продолжить; анкета не закрывается. Обход — раз в 5 минут,
 * ступень выбирает `QuestionnaireAr.sweepIdle`, повторный прогон пуст (флаги
 * ступеней).
 */
export const RemindIdleQuestionnairesJobDef = JobDef.define({
  name: 'remindIdleQuestionnaires',
  label: 'Напоминания о незавершённых анкетах',
  description:
    'Раз в 5 минут обходит обычные анкеты в работе без ответа: через сутки и через неделю простоя приглашает продолжить. Анкету не закрывает.',
  schedule: { kind: 'interval', intervalMs: INTERVAL_MS },
  scans: [QuestionnaireArDef],
  emits: [QuestionnaireEvents.continueInvite],
});
