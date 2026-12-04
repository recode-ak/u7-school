import type { StudentAr, StudySessionsReport } from '@u7-scl/domain/stream';

/** Что даёт расчёт миграции: отчёт оператору и записи, готовые к UoW. */
export type StudySessionsPlan = {
  readonly report: StudySessionsReport;
  /** Записи с восстановленными занятиями — их регистрирует применение. */
  readonly changed: readonly StudentAr[];
};
