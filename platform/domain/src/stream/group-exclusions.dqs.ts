import type { ReadonlyAr } from 'dmg-core';
import { GroupBasesDqs } from './group-bases.dqs';
import type { StudentAr } from './student/student.ar';
import { STUDENT_GROUP_KEY } from './student-group.const';
import type { GroupBasisFacts, GroupMemberTarget } from './student-group.types';

/**
 * DQS «кого исключить из группы студентов» (D-40): ушёл с потока — исключают
 * пользователя его записи, если у него нет основания остаться (Р-10). Основания
 * решает `GroupBasesDqs`; цель берётся из записи, поэтому устаревшее событие не
 * исключает вернувшегося.
 */
export class GroupExclusionsDqs {
  private readonly bases: GroupBasesDqs;

  /**
   * @param left запись, чей владелец пересматривается (из события ухода или
   * смены выбора); `undefined` — её уже нет.
   * @param userRecords все записи её пользователя.
   * @param facts роли школы и потоки с удалённой темой.
   */
  constructor(
    private readonly left: ReadonlyAr<StudentAr> | undefined,
    userRecords: readonly ReadonlyAr<StudentAr>[],
    facts: GroupBasisFacts,
  ) {
    this.bases = new GroupBasesDqs(userRecords, facts);
  }

  /** Цели исключения; пусто — исключать некого. */
  exclusions(): GroupMemberTarget[] {
    if (this.left === undefined) return [];
    if (this.bases.hasBasis()) return [];
    return [{ community: STUDENT_GROUP_KEY, person: this.left.view().userId }];
  }
}
