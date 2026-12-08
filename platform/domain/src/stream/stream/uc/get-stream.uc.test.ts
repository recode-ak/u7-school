import { describe, expect, it } from 'bun:test';
import { GetStreamUcDef } from './get-stream.uc';

// Контракт выхода `getStream`: признак входа — обязательный булев `acceptsEntry`
// («в наборе или идёт»), `isEnrolling` остаётся «только набор». Значения по
// статусам — тест реализации в backend (`get-stream.flags.uc.test.ts`).

describe('GetStreamUcDef — выход', () => {
  it('acceptsEntry — обязательное поле выхода, рядом с isEnrolling', () => {
    const entries = GetStreamUcDef.output.entries;

    expect(entries).toHaveProperty('acceptsEntry');
    expect(entries).toHaveProperty('isEnrolling');
    expect(entries.acceptsEntry.type).toBe('boolean');
  });
});
