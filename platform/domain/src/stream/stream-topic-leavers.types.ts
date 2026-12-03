import type { ReadonlyAr } from 'dmg-core';
import type { StudentAr } from './student/student.ar';
import type { GroupBasisFacts } from './student-group.types';

/**
 * Кандидат на исключение после удаления темы потока (Ф6, В8): выпускник
 * потока, все его записи студента и факты оснований. Собирает кандидатов
 * прикладной слой (`GroupFactsCollector`), решает DQS.
 */
export type TopicLeaverCandidate = {
  readonly userId: string;
  readonly records: readonly ReadonlyAr<StudentAr>[];
  readonly facts: GroupBasisFacts;
};
