import type { ReadonlyAr } from 'dmg-core';
import type { StudentAr } from './student/student.ar';
import type { GroupBasis, GroupBasisFacts } from './student-group.types';

/**
 * DQS «основания членства в группе студентов школы» (Р-10, D-40): по записям
 * пользователя и фактам решает, есть ли основание остаться в группе. Порядок
 * оснований фиксирован и не зависит от порядка записей. Только читает
 * (DOM-14): ни часов, ни репозиториев.
 *
 * @see group-bases.dqs.test.ts — ветки оснований
 */
export class GroupBasesDqs {
  constructor(
    private readonly records: readonly ReadonlyAr<StudentAr>[],
    private readonly facts: GroupBasisFacts,
  ) {}

  /**
   * Все найденные основания в фиксированном порядке: `studying`,
   * `wants_to_continue`, `graduate`, `school_role`, `organizer_decision`.
   */
  bases(): GroupBasis[] {
    const bases: GroupBasis[] = [];
    if (this.records.some((record) => record.isInProgress())) {
      bases.push('studying');
    }
    if (this.records.some((record) => record.wantsToContinue())) {
      bases.push('wants_to_continue');
    }
    if (this.records.some((record) => this.isGraduate(record))) {
      bases.push('graduate');
    }
    if (this.facts.schoolRoles.length > 0) bases.push('school_role');
    if (this.facts.admittedByOrganizer) bases.push('organizer_decision');
    return bases;
  }

  /** Основание есть — из группы не исключают. */
  hasBasis(): boolean {
    return this.bases().length > 0;
  }

  /**
   * Выпускник, чью тему ещё не удалил бот и которого организатор не убрал при
   * пересмотре (Ф7): тема удалена или запись убрана — основание `graduate`
   * пропадает (Р-10). В Ф4 тем у потоков нет — набор пуст (Ф6 подставит потоки).
   */
  private isGraduate(record: ReadonlyAr<StudentAr>): boolean {
    return (
      record.holdsAlumniBasis() &&
      !this.facts.removedTopicStreamIds.has(record.view().streamId)
    );
  }
}
