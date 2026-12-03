import { describe, expect, it } from 'bun:test';
import {
  EnrollmentAttemptAr,
  EnrollmentAttemptArDef,
  type EnrollmentAttemptPair,
} from '@u7-scl/domain/stream';
import { expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import { EnrollmentAttemptId } from './enrollment-attempt-id';

// П-3: id записи попыток выводится из пары «человек + поток» — одна пара
// даёт одну запись, вторая попытка записать ту же — конфликт версии, а не
// дубль в файле (гонка двух первых неудач). Алгоритм id — sha256 пары, домен
// его не знает: `uuid` приходит в `EnrollmentAttemptAr.create` извне.

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const STREAM = '33333333-3333-4333-8333-333333333333';
const OTHER_STREAM = '44444444-4444-4444-8444-444444444444';
const T0 = Date.UTC(2026, 5, 1, 10);

const pair: EnrollmentAttemptPair = { userId: USER, streamId: STREAM };

describe('EnrollmentAttemptId.of — id пары', () => {
  it('та же пара — тот же id, другой человек или поток — другой', () => {
    const first = EnrollmentAttemptId.of(pair);

    expect(EnrollmentAttemptId.of(pair)).toBe(first);
    expect(EnrollmentAttemptId.of({ ...pair, userId: OTHER_USER })).not.toBe(
      first,
    );
    expect(
      EnrollmentAttemptId.of({ ...pair, streamId: OTHER_STREAM }),
    ).not.toBe(first);
  });

  it('id проходит схему состояния: запись с ним валидна', () => {
    const uuid = EnrollmentAttemptId.of(pair);
    const ar = expectOk(EnrollmentAttemptAr.create({ uuid, ...pair }, T0));

    expect(ar.uuid).toBe(uuid);
    expect(
      v.safeParse(EnrollmentAttemptArDef.state, ar.snapshot()).success,
    ).toBe(true);
  });
});
