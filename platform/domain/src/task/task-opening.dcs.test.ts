import { describe, expect, it } from 'bun:test';
import { expectOk, testUuid } from 'dmg-core/testing';
import { TaskAr } from './task/task.ar';
import { TaskOpeningDcs } from './task-opening.dcs';
import type { TaskOpeningRequest } from './task-opening.types';

// Открытие дела исполнителям: у кого открытой задачи нет — новая, у кого
// есть — обновлены `refs`, момент открытия прежний (Р-1). Вход — открытые
// задачи этого вида и ключа (выборка UC), id новых задач — фабрика вызывающего.

const KIND = 'stream.groupJoinRequest';
const KEY = 'participant-1';
const A = testUuid(1);
const B = testUuid(2);
const T0 = Date.UTC(2026, 11, 8, 9);
const T1 = Date.UTC(2026, 11, 9, 9);
const REFS = { participantId: KEY, userId: 'user-2' };

const request = (executorIds: string[]): TaskOpeningRequest => ({
  kind: KIND,
  key: KEY,
  refs: REFS,
  executorIds,
});

/** Фабрика id новых задач: по порядку вызова. */
function ids() {
  let n = 100;
  return () => testUuid(++n);
}

const openFor = (executorId: string) =>
  expectOk(
    TaskAr.create(
      {
        uuid: crypto.randomUUID(),
        kind: KIND,
        key: KEY,
        refs: { participantId: KEY, userId: 'user-1' },
        executorId,
      },
      T0,
    ),
  );

describe('TaskOpeningDcs', () => {
  it('открытых нет — по новой задаче на каждого исполнителя', () => {
    const res = expectOk(
      new TaskOpeningDcs([]).apply(request([A, B]), ids(), T1),
    );

    expect(res.refreshed).toEqual([]);
    expect(res.opened.map((t) => t.snapshot())).toEqual([
      expect.objectContaining({
        uuid: testUuid(101),
        executorId: A,
        kind: KIND,
        key: KEY,
        refs: REFS,
        status: 'open',
        createdAt: T1,
      }),
      expect.objectContaining({
        uuid: testUuid(102),
        executorId: B,
        kind: KIND,
        key: KEY,
        refs: REFS,
        status: 'open',
        createdAt: T1,
      }),
    ]);
  });

  it('у исполнителя открытая есть — обновлена, новой нет; другому — новая', () => {
    const existing = openFor(A);

    const res = expectOk(
      new TaskOpeningDcs([existing]).apply(request([A, B]), ids(), T1),
    );

    expect(res.refreshed).toEqual([existing]);
    expect(existing.snapshot()).toMatchObject({ refs: REFS, createdAt: T0 });
    expect(res.opened.map((t) => t.executorId)).toEqual([B]);
  });

  it('у исполнителя открытая с теми же refs — refreshed пуст, новой нет', () => {
    const existing = expectOk(
      TaskAr.create(
        {
          uuid: crypto.randomUUID(),
          kind: KIND,
          key: KEY,
          refs: REFS,
          executorId: A,
        },
        T0,
      ),
    );
    const before = existing.snapshot();

    const res = expectOk(
      new TaskOpeningDcs([existing]).apply(request([A]), ids(), T1),
    );

    expect(res).toEqual({ opened: [], refreshed: [] });
    expect(existing.snapshot()).toEqual(before);
  });

  it.each([
    ['в прошлом — момент дела', T0, T0],
    ['в будущем — момент вызова', T1 + 1000, T1],
    ['не задан — момент вызова', undefined, T1],
  ])('since %s', (_, since, createdAt) => {
    const res = expectOk(
      new TaskOpeningDcs([]).apply({ ...request([A]), since }, ids(), T1),
    );

    expect(res.opened.map((t) => t.snapshot().createdAt)).toEqual([createdAt]);
  });

  it('исполнитель повторён во входе — одна задача', () => {
    const res = expectOk(
      new TaskOpeningDcs([]).apply(request([A, A]), ids(), T1),
    );

    expect(res.opened.map((t) => t.executorId)).toEqual([A]);
  });

  it('исполнителей нет — ничего', () => {
    const res = expectOk(new TaskOpeningDcs([]).apply(request([]), ids(), T1));

    expect(res).toEqual({ opened: [], refreshed: [] });
  });
});
