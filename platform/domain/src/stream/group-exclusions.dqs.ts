import type { ReadonlyAr } from 'dmg-core';
import { SchoolStudentDqs } from './school-student.dqs';
import type { StudentAr } from './student/student.ar';
import { STUDENT_GROUP_KEY } from './student-group.const';
import type { GroupExclusion } from './student-group.types';

/**
 * DQS «кого исключить из группы студентов» (D-40): ушёл с потока — исключают
 * пользователя его записи, если он не вернулся и не учится по другой записи
 * (повтор устаревшего события не должен исключить вернувшегося). Оснований
 * ухода у группы пока нет: выбывает любой, чья запись выбыла; до модуля школы
 * правило меняется только здесь.
 */
export class GroupExclusionsDqs {
  /**
   * @param left запись из события об уходе; `undefined` — её уже нет.
   * @param userRecords все записи её пользователя.
   */
  constructor(
    private readonly left: ReadonlyAr<StudentAr> | undefined,
    private readonly userRecords: readonly ReadonlyAr<StudentAr>[],
  ) {}

  /** Цели исключения; пусто — исключать некого. */
  exclusions(): GroupExclusion[] {
    if (this.left === undefined) return [];
    if (new SchoolStudentDqs(this.userRecords).isStudent()) return [];
    return [{ community: STUDENT_GROUP_KEY, person: this.left.view().userId }];
  }
}
