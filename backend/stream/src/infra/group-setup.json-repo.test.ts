import { GroupSetupAr, type GroupSetupState } from '@u7-scl/domain/stream';
import { expectOk, RepoContract } from 'dmg-core/testing';
import type { GroupSetupRepo } from '../group-setup/group-setup.repo';
import { GroupSetupRepoFake } from '../group-setup/group-setup.repo.fake';
import { GroupSetupJsonRepo } from './group-setup.json-repo';

// Репозиторий настройки группы студентов (`<dbDir>/streams/group-setups.json`):
// массив снимков, одна запись на школу, ведёт её Job проверки.
// Контракт репозитория — набор `RepoContract` (D-128).

const T0 = Date.UTC(2026, 5, 1, 10);

new RepoContract<GroupSetupAr, GroupSetupState, GroupSetupRepo>({
  name: 'GroupSetupJsonRepo',
  real: (path) => new GroupSetupJsonRepo(path),
  fake: () => new GroupSetupRepoFake(),
  sample: (uuid) => expectOk(GroupSetupAr.create({ uuid }, T0)),
  restore: GroupSetupAr.restore,
}).describe();
