import { describe, expect, it } from 'bun:test';
import { DeterministicId } from './deterministic-id';

// Id хранится в данных: значения для известных `seed` закреплены, алгоритм
// (sha256 + биты версии 8 и варианта RFC 4122) менять нельзя.

describe('DeterministicId', () => {
  it('алгоритм закреплён: известные seed дают прежние id', () => {
    const school = 'a0000000-0000-4000-8000-000000000001';
    const user = '11111111-1111-4111-8111-111111111111';

    expect(new DeterministicId(`group-review:${school}`).uuid()).toBe(
      '08fa5f9c-e62f-8189-87e8-b03a36bf6df0',
    );
    expect(
      new DeterministicId(`group-participant:${school}:${user}`).uuid(),
    ).toBe('a9344448-77b9-8312-b102-0fa81f98b1ac');
  });

  it('тот же seed — тот же id, другой — другой', () => {
    expect(new DeterministicId('a').uuid()).toBe(
      new DeterministicId('a').uuid(),
    );
    expect(new DeterministicId('a').uuid()).not.toBe(
      new DeterministicId('b').uuid(),
    );
  });
});
