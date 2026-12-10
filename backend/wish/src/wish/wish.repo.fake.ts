import {
  WishAr,
  WishArDef,
  type WishState,
  type WishTargetVo,
} from '@u7-scl/domain/wish';
import { MemoryRepo } from 'dmg-core/testing';
import type { WishRepo } from './wish.repo';

/**
 * Фейк порта `WishRepo` для тестов UC/ER: запись — память базы, выборки —
 * `where` по ключам снимка и вопрос Ar `isFor`, как у `WishJsonRepo`
 * (сверяет `RepoContract`, D-128). Тест вправе присвоить ответ полем —
 * присваивание заменяет реализованную выборку.
 */
export class WishRepoFake
  extends MemoryRepo<WishAr, WishState>
  implements WishRepo
{
  constructor() {
    super(WishArDef, WishAr.restore);
  }

  findById = async (uuid: string) => this.restored(uuid);
  findByUser = async (userId: string) => this.where((s) => s.userId === userId);
  findAllByKind = async (kind: 'course' | 'module') =>
    this.where((s) => s.target.kind === kind);
  findAllByUserAndTarget = async (userId: string, target: WishTargetVo) =>
    this.where((s) => s.userId === userId).filter((w) => w.isFor(target));
}
