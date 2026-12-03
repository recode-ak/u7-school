import type { ReadonlyAr, Timestamp } from 'dmg-core';
import type { SchoolDay } from './school-day';
import type { StudentAr } from './student/student.ar';
import type { GroupBasisFacts } from './student-group.types';

/**
 * Человек, которого может коснуться пересмотр выпускников (Ф7, В5): все его
 * записи студента и факты оснований. Собирает кандидатов прикладной слой
 * (`GroupFactsCollector`), решает DQS.
 */
export type AlumniCandidate = {
  readonly userId: string;
  readonly records: readonly ReadonlyAr<StudentAr>[];
  readonly facts: GroupBasisFacts;
};

/** Условия срока пересмотра: день школы и срок в календарных месяцах (Ф7, В3). */
export type AlumniReviewTerm = {
  readonly day: SchoolDay;
  readonly months: number;
};

/**
 * Кому пора на пересмотр (Ф7, В3): последний учебный момент человека и момент,
 * когда срок истёк; `record` — запись последнего выпуска (она же даёт момент).
 * Порядок ответа — давние первыми.
 */
export type AlumniDue = {
  readonly userId: string;
  readonly record: ReadonlyAr<StudentAr>;
  readonly lastStudiedAt: Timestamp;
  readonly dueAt: Timestamp;
};
