import {
  StreamNumeratorAr,
  type StreamNumeratorState,
} from '@u7-scl/domain/stream';
import { expectOk, RepoContract } from 'dmg-core/testing';
import type { StreamNumeratorRepo } from '../stream-numerator/stream-numerator.repo';
import { StreamNumeratorRepoFake } from '../stream-numerator/stream-numerator.repo.fake';
import { StreamNumeratorJsonRepo } from './stream-numerator.json-repo';

// Репозиторий нумератора потоков (`<dbDir>/streams/stream-numerators.json`):
// массив снимков, одна запись на школу, пишет её создание потока.
// Контракт репозитория — набор `RepoContract` (D-128).

const T0 = Date.UTC(2026, 5, 1, 10);

new RepoContract<StreamNumeratorAr, StreamNumeratorState, StreamNumeratorRepo>({
  name: 'StreamNumeratorJsonRepo',
  real: (path) => new StreamNumeratorJsonRepo(path),
  fake: () => new StreamNumeratorRepoFake(),
  sample: (uuid) => expectOk(StreamNumeratorAr.create({ uuid }, T0)),
  restore: StreamNumeratorAr.restore,
}).describe();
