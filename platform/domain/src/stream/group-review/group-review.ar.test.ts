import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import { GroupReviewAr, GroupReviewArDef } from './group-review.ar';
import { GroupReviewEvents } from './group-review.events';

// Круг пересмотра выпускников (Ф7.2, В7): запись на школу — «когда в последний
// раз спросили организаторов». Решает, кого спрашивать, `AlumniReviewDqs`;
// агрегат только ведёт часы круга и публикует событие. `request` с нулём людей —
// `unchanged`: версия и `updatedAt` не растут, событий нет, метка прежняя.
// Часы — параметр `at` (DOM-14). Id выводит прикладной слой (`GroupReviewId`).

const REVIEW = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 5, 1, 10);
const T1 = T0 + DAY;
const T2 = T1 + DAY;

const stored = (
  extra: Partial<Parameters<typeof GroupReviewAr.restore>[0]> = {},
) => ({
  uuid: REVIEW,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

const requested = (count: number) =>
  GroupReviewEvents.requested.make({ reviewId: REVIEW, count });

describe('GroupReviewAr.create', () => {
  it('пустой круг: метки нет, createdAt = updatedAt = at, version 0, событий нет', () => {
    const ar = expectOk(GroupReviewAr.create({ uuid: REVIEW }, T0));

    expect(ar.snapshot()).toStrictEqual(stored());
    expect(ar.lastRequestedAt()).toBeUndefined();
    expect(ar.pullEvents()).toEqual([]);
    expect(v.safeParse(GroupReviewArDef.state, ar.snapshot()).success).toBe(
      true,
    );
  });
});

describe('GroupReviewAr.restore и lastRequestedAt', () => {
  it('метка из хранилища отдаётся как есть', () => {
    const ar = GroupReviewAr.restore(stored({ requestedAt: T1 }));

    expect(ar.lastRequestedAt()).toBe(T1);
    expect(ar.snapshot()).toStrictEqual(stored({ requestedAt: T1 }));
  });

  it('запись без метки: lastRequestedAt — undefined', () => {
    expect(GroupReviewAr.restore(stored()).lastRequestedAt()).toBeUndefined();
  });
});

describe('GroupReviewAr.request', () => {
  it('есть кого спросить: requested, метка = at, версия растёт, одно событие requested { reviewId, count }', () => {
    const ar = GroupReviewAr.restore(stored());

    expect(expectOk(ar.request(3, T1))).toBe('requested');

    expect(ar.snapshot()).toStrictEqual(
      stored({ requestedAt: T1, updatedAt: T1, version: 1 }),
    );
    expect(ar.lastRequestedAt()).toBe(T1);
    expect(ar.pullEvents()).toEqual([requested(3)]);
  });

  it('новый круг после старого: метка переезжает на новый момент, событие со своим count', () => {
    const ar = GroupReviewAr.restore(
      stored({ requestedAt: T1, updatedAt: T1, version: 1 }),
    );

    expect(expectOk(ar.request(2, T2))).toBe('requested');

    expect(ar.snapshot()).toStrictEqual(
      stored({ requestedAt: T2, updatedAt: T2, version: 2 }),
    );
    expect(ar.pullEvents()).toEqual([requested(2)]);
  });

  it('спрашивать некого (0): unchanged, записи и события нет', () => {
    const ar = GroupReviewAr.restore(stored());

    expect(expectOk(ar.request(0, T1))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(stored());
    expect(ar.lastRequestedAt()).toBeUndefined();
    expect(ar.pullEvents()).toEqual([]);
  });

  it('0 у круга с меткой: метка и версия прежние', () => {
    const before = stored({ requestedAt: T1, updatedAt: T1, version: 1 });
    const ar = GroupReviewAr.restore(before);

    expect(expectOk(ar.request(0, T2))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('запись в хранилище без метки и без version читается (D-36): updatedAt = createdAt, version 0', () => {
    const parsed = v.parse(GroupReviewArDef.state, {
      uuid: REVIEW,
      createdAt: T0,
    });

    expect(parsed).toStrictEqual(stored());
  });
});
