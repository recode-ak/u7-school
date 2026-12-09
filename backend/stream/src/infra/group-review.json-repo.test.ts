import { GroupReviewAr, type GroupReviewState } from '@u7-scl/domain/stream';
import { expectOk, RepoContract } from 'dmg-core/testing';
import type { GroupReviewRepo } from '../group-review/group-review.repo';
import { GroupReviewRepoFake } from '../group-review/group-review.repo.fake';
import { GroupReviewJsonRepo } from './group-review.json-repo';

// Репозиторий круга пересмотра выпускников (`<dbDir>/streams/group-reviews.json`):
// массив снимков, одна запись на школу, пишет её только Job раз в сутки.
// Контракт репозитория — набор `RepoContract` (D-128).

const T0 = Date.UTC(2026, 5, 1, 10);

new RepoContract<GroupReviewAr, GroupReviewState, GroupReviewRepo>({
  name: 'GroupReviewJsonRepo',
  real: (path) => new GroupReviewJsonRepo(path),
  fake: () => new GroupReviewRepoFake(),
  sample: (uuid) => expectOk(GroupReviewAr.create({ uuid }, T0)),
  restore: GroupReviewAr.restore,
}).describe();
