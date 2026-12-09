import { LessonAr, LessonArDef, type LessonState } from '@u7-scl/domain/course';
import { MemoryRepo } from 'dmg-core/testing';
import type { LessonRepo } from './lesson.repo';

/**
 * Фейк порта `LessonRepo` для тестов UC: запись — память базы, `findByIds` —
 * `where` по uuid: порядок вставки, как порядок файла у настоящего (сверяет
 * `RepoContract`, D-128). Тест может подменить `findByIds` присваиванием.
 */
export class LessonRepoFake
  extends MemoryRepo<LessonAr, LessonState>
  implements LessonRepo
{
  constructor() {
    super(LessonArDef, LessonAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
  findByIds = async (ids: readonly string[]) =>
    this.where((s) => ids.includes(s.uuid));
}
