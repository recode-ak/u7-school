import { describe, expect, it } from 'bun:test';
import { GroupReviewAr } from '@u7-scl/domain/stream';
import { expectOk } from 'dmg-core/testing';
import { GroupReviewId } from './group-review-id';

// Ф7.2, В7: круг пересмотра — один агрегат на школу, id выводится из id школы.
// Две сборки одного Job (или гонка двух первых прогонов) получают один адрес:
// вторая запись — конфликт версии, а не дубль в файле. Алгоритм (sha256)
// домен не знает — `uuid` приходит в `GroupReviewAr.create` извне (образец —
// `group-participant-id.test.ts`).

const SCHOOL = 'a0000000-0000-4000-8000-000000000001';
const OTHER_SCHOOL = 'a0000000-0000-4000-8000-000000000002';
const T0 = Date.UTC(2026, 5, 1, 10);

describe('GroupReviewId — id круга пересмотра', () => {
  it('та же школа — тот же id', () => {
    expect(GroupReviewId.of(SCHOOL)).toBe(GroupReviewId.of(SCHOOL));
  });

  it('другая школа — другой id', () => {
    expect(GroupReviewId.of(OTHER_SCHOOL)).not.toBe(GroupReviewId.of(SCHOOL));
  });

  it('id не совпадает с id школы', () => {
    expect(GroupReviewId.of(SCHOOL)).not.toBe(SCHOOL);
  });

  it('id — настоящий uuid: агрегат с ним создаётся, uuid в агрегате тот же', () => {
    const uuid = GroupReviewId.of(SCHOOL);
    const ar = expectOk(GroupReviewAr.create({ uuid }, T0));

    expect(ar.uuid).toBe(uuid);
    expect(uuid).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });
});
