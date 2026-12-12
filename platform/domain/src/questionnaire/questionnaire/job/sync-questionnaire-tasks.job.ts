import { SyncTasksUcDef } from '@o-scl/domain/task/contract';
import { JobDef } from 'dmg-core';
import { QuestionnaireArDef } from '../questionnaire.ar';

/** Сверка — при старте и раз в сутки. */
export const SYNC_INTERVAL_MS = 24 * 60 * 60 * 1000;

/**
 * Сверка дел «Завершить анкету»: при старте и раз в сутки приводит их к
 * обычным анкетам в работе. Анкеты отбирает репозиторий, конверт дела —
 * `QuestionnaireCompleteTask`, сверяет модуль задач (`syncTasks`); Job
 * только проводит.
 */
export const SyncQuestionnaireTasksJobDef = JobDef.define({
  name: 'syncQuestionnaireTasks',
  label: 'Сверить задачи «Завершить анкету»',
  description:
    'При старте и раз в сутки приводит дела «Завершить анкету» к начатым анкетам: заводит дело респонденту анкеты, начатой без дела (в том числе до выпуска), закрывает дела анкет, которые уже завершены или прерваны.',
  schedule: {
    kind: 'interval',
    intervalMs: SYNC_INTERVAL_MS,
    runAtStart: true,
  },
  scans: [QuestionnaireArDef],
  calls: [SyncTasksUcDef],
  emits: [],
});
