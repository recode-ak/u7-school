import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import { TaskAr } from './task.ar';
import type { OpenTask } from './task.types';

const ID = '0b6f2c1e-8a4d-4f3b-9c2e-1d5a7b9e3f10';
const EXECUTOR = '7c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f';
const T0 = Date.UTC(2026, 11, 8, 9);
const T1 = Date.UTC(2026, 11, 9, 9);
const T2 = Date.UTC(2026, 11, 10, 9);

const openInput: OpenTask = {
  uuid: ID,
  kind: 'stream.groupJoinRequest',
  key: 'participant-1',
  refs: { participantId: 'participant-1', userId: 'user-1' },
  executorId: EXECUTOR,
};

const opened = () => expectOk(TaskAr.create(openInput, T0));

describe('TaskAr.create', () => {
  it('открытая задача с видом, ключом, refs, исполнителем и моментом открытия', () => {
    expect(opened().snapshot()).toEqual({
      uuid: ID,
      kind: 'stream.groupJoinRequest',
      key: 'participant-1',
      refs: { participantId: 'participant-1', userId: 'user-1' },
      executorId: EXECUTOR,
      status: 'open',
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });
});

describe('TaskAr.close', () => {
  it('открытая → закрыта с исходом и моментом закрытия', () => {
    const task = opened();

    expectOk(task.close('done', T1));

    expect(task.snapshot()).toMatchObject({
      status: 'closed',
      outcome: 'done',
      closedAt: T1,
    });
  });

  it('закрытая — повтор без изменений и без отказа (Р-3)', () => {
    const task = opened();
    expectOk(task.close('done', T1));
    const before = task.snapshot();

    expectOk(task.close('cancelled', T2));

    expect(task.snapshot()).toEqual(before);
  });
});

describe('TaskAr.refresh', () => {
  it('открытая — новые refs, момент открытия прежний (Р-1)', () => {
    const task = opened();
    const refs = { participantId: 'participant-1', userId: 'user-2' };

    expectOk(task.refresh(refs, T1));

    expect(task.snapshot()).toMatchObject({ refs, createdAt: T0 });
  });

  it('закрытая — без изменений (Р-2)', () => {
    const task = opened();
    expectOk(task.close('done', T1));
    const before = task.snapshot();

    expectOk(task.refresh({ participantId: 'other' }, T2));

    expect(task.snapshot()).toEqual(before);
  });
});
