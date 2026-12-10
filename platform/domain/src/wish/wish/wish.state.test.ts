import { describe, expect, test } from 'bun:test';
import * as v from 'valibot';
import { WishArDef } from './wish.ar';

/** `WishArDef.state` — схема, которой читается файл желаний. */
describe('WishArDef.state', () => {
  test('прежняя форма записи (courseId вместо target) — отказ', () => {
    const legacy = {
      uuid: crypto.randomUUID(),
      userId: crypto.randomUUID(),
      status: 'pending',
      courseId: crypto.randomUUID(),
      createdAt: Date.UTC(2026, 7, 26, 10),
    };
    expect(v.safeParse(WishArDef.state, legacy).success).toBe(false);
  });
});
