import { describe, expect, it } from 'bun:test';
import { StreamNumeratorAr } from '@u7-scl/domain/stream';
import { expectOk } from 'dmg-core/testing';
import { StreamNumeratorId } from './stream-numerator-id';

// Ф7а, В1: нумератор потоков — один агрегат на школу, id выводится из id
// школы. Две первые выдачи, пришедшие вместе, получают один адрес: вторая
// запись — конфликт версии, а не дубль в файле. Алгоритм (sha256) домен не
// знает — `uuid` приходит в `StreamNumeratorAr.create` извне (образец —
// `group-review-id.test.ts`).

const SCHOOL = 'a0000000-0000-4000-8000-000000000001';
const OTHER_SCHOOL = 'a0000000-0000-4000-8000-000000000002';
const T0 = Date.UTC(2026, 5, 1, 10);

describe('StreamNumeratorId — id нумератора потоков школы', () => {
  it('та же школа — тот же id', () => {
    expect(StreamNumeratorId.of(SCHOOL)).toBe(StreamNumeratorId.of(SCHOOL));
  });

  it('другая школа — другой id', () => {
    expect(StreamNumeratorId.of(OTHER_SCHOOL)).not.toBe(
      StreamNumeratorId.of(SCHOOL),
    );
  });

  it('id не совпадает с id школы', () => {
    expect(StreamNumeratorId.of(SCHOOL)).not.toBe(SCHOOL);
  });

  it('id — настоящий uuid: агрегат с ним создаётся, uuid в агрегате тот же', () => {
    const uuid = StreamNumeratorId.of(SCHOOL);
    const ar = expectOk(StreamNumeratorAr.create({ uuid }, T0));

    expect(ar.uuid).toBe(uuid);
    expect(uuid).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });
});
