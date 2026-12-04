import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import { WishAr } from './wish/wish.ar';
import type { WishState, WishStatus } from './wish/wish.state';
import { WishNextChoiceDcs } from './wish-next-choice.dcs';
import type { NextChoice } from './wish-next-choice.types';

// Желание по выбору «что дальше» выпускника: «дальше» — следующий модуль
// курса, «повторить» — тот же модуль, «не решил» — ничего. Смена выбора
// отменяет желание, созданное прошлым выбором после этого же потока;
// желания, выраженные человеком сам, и выбор после других потоков не трогаются.

const USER = '5e3d1c2b-7a6f-4e8d-b9c0-a1f2e3d4c5b6';
const STREAM = '6f1a2b3c-4d5e-4f60-8a7b-9c0d1e2f3a4b';
const OTHER_STREAM = '7a2b3c4d-5e6f-4a71-9b8c-0d1e2f3a4b5c';
const MODULE = '0b6f2c1e-8a4d-4f3b-9c2e-1d5a7b9e3f10';
const NEXT_MODULE = '3f2e1d0c-9b8a-4765-8432-10fedcba9876';
const NEW_WISH = '4a3f2e1d-0c9b-4876-9543-210fedcba987';
const T0 = Date.UTC(2026, 7, 26, 10);
const T1 = Date.UTC(2026, 7, 27);

const choice = (preference: NextChoice['preference']): NextChoice => ({
  userId: USER,
  streamId: STREAM,
  moduleId: MODULE,
  preference,
});

const wish = (
  status: WishStatus,
  moduleId: string,
  extra: Partial<WishState> = {},
) =>
  WishAr.restore({
    uuid: crypto.randomUUID(),
    userId: USER,
    target: { kind: 'module', moduleId },
    status,
    createdAt: T0,
    updatedAt: T0,
    version: 0,
    ...extra,
  });

/** Желание, созданное выбором после потока `streamId`. */
const chosen = (status: WishStatus, moduleId: string, streamId = STREAM) =>
  wish(status, moduleId, { chosenAfterStreamId: streamId });

const apply = (
  dcs: WishNextChoiceDcs,
  place: { readonly nextModuleId?: string } | undefined = undefined,
) => expectOk(dcs.apply(place, NEW_WISH, T1));

describe('WishNextChoiceDcs.needsPlace — нужен ли модуль курсов', () => {
  it('только «дальше» спрашивает следующий модуль', () => {
    expect(new WishNextChoiceDcs(choice('wants_next'), []).needsPlace()).toBe(
      true,
    );
    expect(new WishNextChoiceDcs(choice('wants_repeat'), []).needsPlace()).toBe(
      false,
    );
    expect(new WishNextChoiceDcs(choice('undecided'), []).needsPlace()).toBe(
      false,
    );
  });
});

describe('WishNextChoiceDcs.apply — новое желание', () => {
  it('«повторить»: желание на тот же модуль, expressed, с потоком выбора', () => {
    const [created, ...rest] = apply(
      new WishNextChoiceDcs(choice('wants_repeat'), []),
    );

    expect(rest).toEqual([]);
    expect(created?.snapshot()).toMatchObject({
      uuid: NEW_WISH,
      userId: USER,
      target: { kind: 'module', moduleId: MODULE },
      status: 'expressed',
      chosenAfterStreamId: STREAM,
      createdAt: T1,
    });
  });

  it('«дальше»: желание на следующий модуль курса', () => {
    const [created] = apply(new WishNextChoiceDcs(choice('wants_next'), []), {
      nextModuleId: NEXT_MODULE,
    });

    expect(created?.snapshot().target).toEqual({
      kind: 'module',
      moduleId: NEXT_MODULE,
    });
  });

  it('«дальше» после последнего модуля или вне курсов — желания нет', () => {
    const dcs = new WishNextChoiceDcs(choice('wants_next'), []);

    expect(apply(dcs, {})).toEqual([]);
    expect(apply(dcs, undefined)).toEqual([]);
  });

  it('«не решил» без прежних желаний — ничего', () => {
    expect(apply(new WishNextChoiceDcs(choice('undecided'), []))).toEqual([]);
  });

  it('активное желание на модуль уже есть (выражено самим) — второе не создаётся', () => {
    const own = wish('expressed', MODULE);

    expect(apply(new WishNextChoiceDcs(choice('wants_repeat'), [own]))).toEqual(
      [],
    );
    expect(own.snapshot().status).toBe('expressed');
  });

  it('повтор того же выбора — желание выбора уже есть, изменений нет', () => {
    const prior = chosen('expressed', MODULE);

    expect(
      apply(new WishNextChoiceDcs(choice('wants_repeat'), [prior])),
    ).toEqual([]);
  });

  it('прежнее желание на модуль реализовано — новое создаётся', () => {
    const [created] = apply(
      new WishNextChoiceDcs(choice('wants_repeat'), [
        chosen('fulfilled', MODULE),
      ]),
    );

    expect(created?.snapshot().uuid).toBe(NEW_WISH);
  });
});

describe('WishNextChoiceDcs.apply — смена выбора', () => {
  it('«повторить» → «дальше»: желание повтора отменено, создано на следующий модуль', () => {
    const prior = chosen('expressed', MODULE);

    const changed = apply(
      new WishNextChoiceDcs(choice('wants_next'), [prior]),
      {
        nextModuleId: NEXT_MODULE,
      },
    );

    expect(changed.map((one) => one.snapshot())).toMatchObject([
      { target: { moduleId: MODULE }, status: 'cancelled', updatedAt: T1 },
      { target: { moduleId: NEXT_MODULE }, status: 'expressed' },
    ]);
  });

  it('→ «не решил»: желание прошлого выбора отменено, своё и после другого потока — нет', () => {
    const prior = chosen('expressed', NEXT_MODULE);
    const own = wish('expressed', MODULE);
    const otherStream = chosen('expressed', MODULE, OTHER_STREAM);

    const changed = apply(
      new WishNextChoiceDcs(choice('undecided'), [prior, own, otherStream]),
    );

    expect(changed).toEqual([prior]);
    expect(prior.snapshot().status).toBe('cancelled');
    expect(own.snapshot().status).toBe('expressed');
    expect(otherStream.snapshot().status).toBe('expressed');
  });

  it('реализованное желание прошлого выбора не отменяется', () => {
    const done = chosen('fulfilled', NEXT_MODULE);

    expect(apply(new WishNextChoiceDcs(choice('undecided'), [done]))).toEqual(
      [],
    );
    expect(done.snapshot().status).toBe('fulfilled');
  });
});
