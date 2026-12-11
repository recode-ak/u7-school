import { describe, expect, it } from 'bun:test';
import { expectOk, testUuid } from 'dmg-core/testing';
import { TaskAr } from './task/task.ar';
import type { TaskRefs } from './task/task.state';
import { TaskSyncDcs } from './task-sync.dcs';
import type { TaskSyncItem, TaskSyncRequest } from './task-sync.types';

// Сверка задач вида с тем, что сейчас ждёт у владельца: что открыть, что
// обновить, что закрыть. Вход — открытые задачи вида у всех исполнителей
// (выборка UC); открытие дела — через `TaskOpeningDcs` (Р-1).

const KIND = 'stream.groupJoinRequest';
const OTHER_KIND = 'stream.groupOutsider';
const A = testUuid(1);
const B = testUuid(2);
const C = testUuid(3);
const T_OLD = Date.UTC(2026, 11, 1, 9);
const T_MID = Date.UTC(2026, 11, 5, 9);
const T0 = Date.UTC(2026, 11, 8, 9);
const T1 = Date.UTC(2026, 11, 9, 9);

const refsOf = (key: string): TaskRefs => ({
  participantId: key,
  userId: `user-${key}`,
});
const item = (key: string, since?: number): TaskSyncItem => ({
  key,
  refs: refsOf(key),
  since,
});
const request = (
  executorIds: string[],
  items: TaskSyncItem[],
  kind = KIND,
): TaskSyncRequest => ({ kind, executorIds, items });

/** Фабрика id новых задач: по порядку вызова. */
function ids() {
  let n = 100;
  return () => testUuid(++n);
}

const open = (executorId: string, key: string, kind = KIND, at = T0) =>
  expectOk(
    TaskAr.create(
      { uuid: crypto.randomUUID(), kind, key, refs: refsOf(key), executorId },
      at,
    ),
  );

const sync = (tasks: TaskAr[], req: TaskSyncRequest) =>
  expectOk(new TaskSyncDcs(tasks).apply(req, ids(), T1));

describe('TaskSyncDcs', () => {
  it('открытых нет: два дела × два исполнителя — четыре новые, createdAt — since дела', () => {
    const res = sync(
      [],
      request([A, B], [item('p1', T_OLD), item('p2', T_MID)]),
    );

    expect(res.closed).toEqual([]);
    expect(res.refreshed).toEqual([]);
    expect(
      res.opened
        .map((t) => [t.executorId, t.key, t.snapshot().createdAt])
        .sort(),
    ).toEqual(
      [
        [A, 'p1', T_OLD],
        [B, 'p1', T_OLD],
        [A, 'p2', T_MID],
        [B, 'p2', T_MID],
      ].sort(),
    );
  });

  it('ключа задачи нет среди дел — закрыта cancelled в at, остальные не тронуты', () => {
    const gone = open(A, 'p1');
    const stays = open(A, 'p2');

    const res = sync([gone, stays], request([A], [item('p2')]));

    expect(res.closed).toEqual([gone]);
    expect(gone.snapshot()).toMatchObject({
      status: 'closed',
      outcome: 'cancelled',
      closedAt: T1,
    });
    expect(stays.snapshot().status).toBe('open');
    expect(res.opened).toEqual([]);
    expect(res.refreshed).toEqual([]);
  });

  it('состав исполнителей: ушедшему закрыто, пришедшему открыто всё ждущее, оставшемуся не тронуто', () => {
    const left = open(A, 'p1');
    const stayed = open(B, 'p1');

    const res = sync(
      [left, stayed],
      request([B, C], [item('p1', T_OLD), item('p2', T_MID)]),
    );

    expect(res.closed).toEqual([left]);
    expect(left.snapshot().outcome).toBe('cancelled');
    expect(
      res.opened
        .map((t) => [t.executorId, t.key, t.snapshot().createdAt])
        .sort(),
    ).toEqual(
      [
        [B, 'p2', T_MID],
        [C, 'p1', T_OLD],
        [C, 'p2', T_MID],
      ].sort(),
    );
    expect(res.refreshed).toEqual([]);
    expect(stayed.snapshot()).toMatchObject({ status: 'open', version: 0 });
  });

  it('всё сходится — все три списка пусты', () => {
    const tasks = [open(A, 'p1'), open(A, 'p2'), open(B, 'p1'), open(B, 'p2')];

    const res = sync(tasks, request([A, B], [item('p1'), item('p2')]));

    expect(res).toEqual({ opened: [], refreshed: [], closed: [] });
  });

  it('другие refs у ждущего дела — задача в refreshed, момент открытия прежний', () => {
    const task = open(A, 'p1');

    const res = sync(
      [task],
      request(
        [A],
        [{ key: 'p1', refs: { participantId: 'p1', userId: 'new' } }],
      ),
    );

    expect(res.refreshed).toEqual([task]);
    expect(task.snapshot()).toMatchObject({
      refs: { participantId: 'p1', userId: 'new' },
      createdAt: T0,
    });
    expect(res.opened).toEqual([]);
    expect(res.closed).toEqual([]);
  });

  it('дубль у исполнителя по ключу — давняя осталась, другая закрыта', () => {
    const newer = open(A, 'p1', KIND, T1);
    const older = open(A, 'p1', KIND, T0);

    const res = sync([newer, older], request([A], [item('p1')]));

    expect(res.closed).toEqual([newer]);
    expect(newer.snapshot().outcome).toBe('cancelled');
    expect(older.snapshot().status).toBe('open');
    expect(res.opened).toEqual([]);
  });

  describe('края', () => {
    it('дел нет — закрыты все задачи вида', () => {
      const tasks = [open(A, 'p1'), open(B, 'p2')];

      const res = sync(tasks, request([A, B], []));

      expect(res.closed).toEqual(tasks);
      expect(res.opened).toEqual([]);
    });

    it('исполнителей нет — закрыты все задачи вида', () => {
      const tasks = [open(A, 'p1'), open(B, 'p1')];

      const res = sync(tasks, request([], [item('p1')]));

      expect(res.closed).toEqual(tasks);
      expect(res.opened).toEqual([]);
    });

    it('ключ повторён среди дел — одна задача на исполнителя, берётся первое', () => {
      const res = sync(
        [],
        request([A], [item('p1', T_OLD), item('p1', T_MID)]),
      );

      expect(res.opened.map((t) => t.snapshot().createdAt)).toEqual([T_OLD]);
    });

    it('задача другого вида во входе — не тронута', () => {
      const foreign = open(A, 'x1', OTHER_KIND);

      const res = sync([foreign], request([A], [item('p1')]));

      expect(res.closed).toEqual([]);
      expect(foreign.snapshot().status).toBe('open');
      expect(res.opened).toHaveLength(1);
    });
  });
});
