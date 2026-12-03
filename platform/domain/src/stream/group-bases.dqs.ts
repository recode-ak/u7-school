import type { ReadonlyAr } from 'dmg-core';
import type { StudentAr } from './student/student.ar';
import type { GroupBasis, GroupBasisFacts } from './student-group.types';

/**
 * DQS «основания членства в группе студентов школы» (Р-10, D-40): решает по
 * записям пользователя и фактам, есть ли основание остаться в группе.
 *
 * Основания: `studying` — есть живая запись; `wants_to_continue` — завершённая
 * запись с выбором «дальше»/«повторить» (`StudentAr.wantsToContinue`);
 * `graduate` — завершённая запись, чей поток не в наборе удалённых тем;
 * `school_role` — роли школы непусты. Порядок фиксирован и не зависит от
 * порядка записей. Только читает (DOM-14): ни часов, ни репозиториев.
 */
export class GroupBasesDqs<R extends ReadonlyAr<StudentAr>> {
  constructor(
    private readonly records: readonly R[],
    private readonly facts: GroupBasisFacts,
  ) {}

  /** Все найденные основания в фиксированном порядке: `studying`, `wants_to_continue`, `graduate`, `school_role`. */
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
    return bases;
  }

  /** Основание есть — из группы не исключают. */
  hasBasis(): boolean {
    return this.bases().length > 0;
  }

  /**
   * Выпускник, чью тему ещё не удалил бот: тема удалена — основание `graduate`
   * пропадает (Р-10). В Ф4 тем у потоков нет — набор пуст (Ф6 подставит потоки).
   */
  private isGraduate(record: ReadonlyAr<StudentAr>): boolean {
    return (
      record.isGraduate() &&
      !this.facts.removedTopicStreamIds.has(record.view().streamId)
    );
  }
}
