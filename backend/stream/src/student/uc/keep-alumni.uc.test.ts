import { beforeEach, describe, expect, it } from 'bun:test';
import {
  ALUMNI_REVIEW_BATCH,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import { organizer } from '../../stream/uc/stream-uc.fixture';
import type { StreamUser } from '../../stream.module';
import { KeepAlumniUc } from './keep-alumni.uc';
import {
  admin,
  anonymous,
  DAY,
  makeEnv,
  mentor,
  OTHER_STREAM,
  owner,
  REQ,
  studentState,
  T0,
  USER,
} from './student-uc.fixture';

// «Оставить выбранных» при пересмотре выпускников (Ф7, В6, П-6): у каждой
// записи-выпускника человека — `keepInGroup(now)`, события нет. Основания и
// срок — тесты `StudentAr` и DQS; здесь — загрузка, регистрация, повтор,
// пачка, право.

const NOW = T0 + 250 * DAY;
const OTHER_USER = '99999999-9999-4999-8999-999999999999';

const userOf = (n: number) =>
  `00000000-0000-4000-8000-1${String(n).padStart(11, '0')}`;
const recordOf = (n: number) =>
  `00000000-0000-4000-8000-2${String(n).padStart(11, '0')}`;

/** Запись-выпускник человека `user`; `n` — отдельный uuid записи. */
const graduate = (
  n: number,
  extra: Parameters<typeof studentState>[1] = {},
  user = USER,
) =>
  studentState('advanced', {
    uuid: recordOf(n),
    userId: user,
    completedAt: T0,
    completionDetails: { nextPreference: 'undecided' },
    ...extra,
  });

let env: ReturnType<typeof makeEnv>;

const ask = (userIds: string[], caller: Caller<StreamUser> = organizer) =>
  new KeepAlumniUc(env.deps, StreamModuleDef).handle({ userIds }, caller, REQ);

const stored = (n: number) =>
  env.students.restoredOrThrow(recordOf(n)).snapshot();

beforeEach(() => {
  env = makeEnv();
  env.ctx.setNow(NOW);
});

describe('KeepAlumniUc', () => {
  it('организатор оставляет выпускника: решение kept с моментом «сейчас», событий нет', async () => {
    env.seedStudents(graduate(1));

    expect(expectOk(await ask([USER]))).toEqual({});

    expect(stored(1).alumniReview).toEqual({ decision: 'kept', at: NOW });
    expect(stored(1).version).toBe(1);
    expect(env.ctx.published).toEqual([]);
  });

  it('у человека две записи-выпускника: решение на обеих; живая запись не тронута', async () => {
    env.seedStudents(
      graduate(1),
      graduate(2, { streamId: OTHER_STREAM }),
      studentState('active', { uuid: recordOf(3) }),
    );

    expectOk(await ask([USER]));

    expect(stored(1).alumniReview).toMatchObject({ decision: 'kept' });
    expect(stored(2).alumniReview).toMatchObject({ decision: 'kept' });
    expect(stored(3).version).toBe(0);
  });

  it('пачка: оставлены названные люди, не названный не тронут', async () => {
    env.seedStudents(
      graduate(1),
      graduate(2, {}, OTHER_USER),
      graduate(3, {}, userOf(3)),
    );

    expectOk(await ask([USER, OTHER_USER]));

    expect(stored(1).alumniReview).toMatchObject({ decision: 'kept' });
    expect(stored(2).alumniReview).toMatchObject({ decision: 'kept' });
    expect(stored(3).alumniReview).toBeUndefined();
  });

  it('повтор нажатия — не ошибка и не событие: решение остаётся kept', async () => {
    env.seedStudents(graduate(1));
    expectOk(await ask([USER]));
    env.ctx.setNow(NOW + DAY);

    expect(expectOk(await ask([USER]))).toEqual({});

    expect(stored(1).alumniReview).toMatchObject({ decision: 'kept' });
    expect(env.ctx.published).toEqual([]);
  });

  it('убранного выпускника «оставить» не возвращает: решение removed, записи нет — тишина', async () => {
    env.seedStudents(
      graduate(1, { alumniReview: { decision: 'removed', at: T0 + 5 } }),
    );

    expect(expectOk(await ask([USER]))).toEqual({});

    expect(stored(1).alumniReview).toEqual({ decision: 'removed', at: T0 + 5 });
    expect(env.students.saved).toEqual([]);
  });

  it('у человека нет записей-выпускников (записей нет вовсе или он учится) — тишина, не ошибка', async () => {
    env.seedStudents(studentState('active', { uuid: recordOf(1) }));

    expect(expectOk(await ask([USER, OTHER_USER]))).toEqual({});

    expect(env.students.saved).toEqual([]);
  });

  it.each([
    ['пустая пачка', () => []],
    [
      'пачка больше предела',
      () =>
        Array.from({ length: ALUMNI_REVIEW_BATCH + 1 }, (_, n) => userOf(n)),
    ],
    ['не uuid', () => ['не-id']],
  ])('вход: %s — INPUT_VALIDATION, ничего не записано', async (_, make) => {
    env.seedStudents(graduate(1));

    const res = await new KeepAlumniUc(env.deps, StreamModuleDef).handle(
      { userIds: make() },
      organizer,
      REQ,
    );

    expectErr(res, 'INPUT_VALIDATION');
    expect(env.students.saved).toEqual([]);
  });

  it('пачка ровно в предел принимается', async () => {
    env.seedStudents();

    const ids = Array.from({ length: ALUMNI_REVIEW_BATCH }, (_, n) =>
      userOf(n),
    );

    expect(expectOk(await ask(ids))).toEqual({});
  });

  it.each([
    ['организатор школы', organizer, 'ok'],
    ['администратор', admin, 'ok'],
    ['ментор вне организаторов', mentor, 'ACCESS_DENIED'],
    ['студент, владелец записи', owner, 'ACCESS_DENIED'],
    ['гость', anonymous, 'UNAUTHORIZED'],
  ] as const)('право: %s → %s', async (_, caller, expected) => {
    env.seedStudents(graduate(1));

    const res = await ask([USER], caller);

    if (expected === 'ok') {
      expectOk(res);
      expect(env.students.saved).toHaveLength(1);
    } else {
      expectErr(res, expected);
      expect(env.students.saved).toEqual([]);
    }
  });
});
