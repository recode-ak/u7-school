import { describe, expect, it } from 'bun:test';
import * as contract from './contract';

// D-69: в контракте нет DCS, Def агрегатов и state; Ar и DQS — только по нужде
// зависимых модулей, с JSDoc «кто и зачем» (D-74). ARC-04 проверяет, кто
// импортирует, а не что экспортирует контракт: состав — ревью, этот тест — от
// возврата внутреннего в контракт под любым новым именем.
const INTERNAL_NAME = /(Dcs|ArDef|State)$/;

describe('StreamModule — контракт', () => {
  it('контракт не экспортирует DCS, Def агрегатов и state (D-69)', () => {
    const internal = Object.keys(contract).filter((name) =>
      INTERNAL_NAME.test(name),
    );

    expect(internal).toEqual([]);
  });
});
