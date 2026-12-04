import type { StudentAr, StudySessionsReport } from '@u7-scl/domain/stream';
import type { Timestamp } from 'dmg-core';
import type { StudySessionsPlan } from './study-sessions-migration.types';

/** Пример восстановленной записи в отчёте. */
type Example = StudySessionsReport['examples'][number];

/** Сколько восстановленных записей отчёт показывает примером. */
const EXAMPLES_LIMIT = 5;

/**
 * Расчёт миграции занятий (Р-7), общий для предпросмотра и применения: какие
 * занятия восстановить, решает `StudentAr.reconstructSessions`, границы
 * занятий для примеров отчёта отдаёт `StudentAr.studySessionsSpan`, отчёт
 * собирается здесь в одном месте. Удаляется после выкатки (долг Ф5 study-time).
 */
export class StudySessionsMigration {
  constructor(private readonly at: Timestamp) {}

  /**
   * Отчёт по записям всех статусов и изменённые записи, в порядке выборки.
   * Записи правятся в памяти: регистрирует их (или нет) вызывающий UC.
   */
  plan(students: readonly StudentAr[]): StudySessionsPlan {
    const changed: StudentAr[] = [];
    const examples: Example[] = [];
    let sessions = 0;
    for (const student of students) {
      const outcome = student.reconstructSessions(this.at);
      if (!outcome.ok || outcome.value.status === 'skipped') continue;
      changed.push(student);
      sessions += outcome.value.sessions;
      if (examples.length < EXAMPLES_LIMIT) {
        const span = student.studySessionsSpan();
        if (span !== undefined) {
          examples.push({
            studentId: student.uuid,
            sessions: outcome.value.sessions,
            ...span,
          });
        }
      }
    }
    return {
      report: {
        records: students.length,
        reconstructed: changed.length,
        skipped: students.length - changed.length,
        sessions,
        examples,
      },
      changed,
    };
  }
}
