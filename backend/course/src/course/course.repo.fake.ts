import { CourseAr, CourseArDef, type CourseState } from '@u7-scl/domain/course';
import { MemoryRepo } from 'dmg-core/testing';
import type { CourseFilter, CourseRepo } from './course.repo';

/**
 * Фейк порта `CourseRepo` для тестов UC: запись — память базы, выборки
 * `findById`/`findByIds` — `where` по uuid (порядок вставки, как порядок файла
 * у настоящего, сверяет `RepoContract`, D-128); `findAll` — ответ задаёт тест
 * присваиванием: сортировка и `limit` не выражаются `where`.
 */
export class CourseRepoFake
  extends MemoryRepo<CourseAr, CourseState>
  implements CourseRepo
{
  constructor() {
    super(CourseArDef, CourseAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
  findByIds = async (ids: readonly string[]) =>
    this.where((s) => ids.includes(s.uuid));
  findAll = this.unanswered<[filter?: CourseFilter], CourseAr[]>('findAll');
}
