import { beforeEach, describe, expect, it } from 'bun:test';
import {
  ListOwnStudentsUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { ListOwnStudentsUc } from './list-own-students.uc';
import {
  closedSession,
  DAY,
  MINUTE,
  makeEnv,
  OTHER_ID,
  OTHER_STREAM,
  owner,
  REQ,
  STREAM,
  stranger,
  streamOf,
  studentState,
  T0,
} from './student-uc.fixture';

// «Мои записи»: все записи вызывающего с потоками, порядок — `OwnStudentDqs.ordered()`
// (живая первой, затем по enrolledAt убыванию; порядок как правило — в тестах DQS,
// здесь — что он применён к записям субъекта). Субъект берётся из вызова: userId во
// входе нет, чужую запись запросить нельзя. Право — `allowAll` по построению.

const LIVE = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const GRADUATE = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const REMOVED = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
const STRANGERS = 'ffffffff-ffff-4fff-8fff-ffffffffffff';

let env: ReturnType<typeof makeEnv>;
const ask = (caller: Caller<StreamUser> = owner) =>
  new ListOwnStudentsUc(env.deps, StreamModuleDef).handle({}, caller, REQ);

beforeEach(() => {
  env = makeEnv();
  env.seedStreams(
    streamOf('active'),
    streamOf('completed', { uuid: OTHER_STREAM }),
  );
});

describe('ListOwnStudentsUc', () => {
  it('все записи пользователя с потоками: живая первой, затем свежие сверху; ушедшие и снятые включены', async () => {
    env.seedStudents(
      studentState('advanced', {
        uuid: GRADUATE,
        streamId: OTHER_STREAM,
        enrolledAt: T0,
      }),
      studentState('abandoned', {
        uuid: REMOVED,
        streamId: OTHER_STREAM,
        enrolledAt: T0 + 2 * DAY,
        abandonDetails: { who: 'mentor', cause: 'by_mentor' },
      }),
      studentState('active', { uuid: LIVE, enrolledAt: T0 + DAY }),
    );

    const res = expectOk(await ask());

    expect(res.map((item) => item.student.uuid)).toEqual([
      LIVE,
      REMOVED,
      GRADUATE,
    ]);
    expect(res.map((item) => item.stream?.uuid)).toEqual([
      STREAM,
      OTHER_STREAM,
      OTHER_STREAM,
    ]);
    expect(res[0]?.student).toMatchObject({
      status: 'active',
      inProgress: true,
    });
  });

  it('чужие записи не попадают: каждый вызывающий видит только свои', async () => {
    env.seedStudents(
      studentState('active', { uuid: LIVE }),
      studentState('advanced', {
        uuid: STRANGERS,
        userId: OTHER_ID,
        streamId: OTHER_STREAM,
      }),
    );

    expect(expectOk(await ask(owner)).map((item) => item.student.uuid)).toEqual(
      [LIVE],
    );
    expect(
      expectOk(await ask(stranger)).map((item) => item.student.uuid),
    ).toEqual([STRANGERS]);
  });

  it('записей нет — пустой список, не ошибка', async () => {
    env.seedStudents();

    expect(expectOk(await ask())).toEqual([]);
  });

  it('поток записи не найден — запись остаётся, потока в элементе нет', async () => {
    env = makeEnv();
    env.seedStreams(streamOf('active'));
    env.seedStudents(
      studentState('advanced', { uuid: GRADUATE, streamId: OTHER_STREAM }),
    );

    const res = expectOk(await ask());

    expect(res).toHaveLength(1);
    expect(res[0]?.student.uuid).toBe(GRADUATE);
    expect(res[0]?.stream).toBeUndefined();
  });

  it('во входе нет userId: субъект берётся из вызова', () => {
    expect(Object.keys(ListOwnStudentsUcDef.input.entries)).toEqual([]);
  });
});

// Окно возврата на «сейчас»: `StudentAr.view()` часов не знает,
// поэтому UC чтения отдаёт `session` на `this.now()` — `returnableUntil` только до
// срока, граница включительно. Правило срока — в домене, UC лишь передаёт время.

const LAST = T0 + 10 * MINUTE;
const UNTIL = LAST + (60 + 180) * MINUTE;
const autoClosed = () =>
  closedSession(T0, LAST, 'timeout', { lastActionAt: LAST });

describe('ListOwnStudentsUc — окно возврата на «сейчас»', () => {
  const sessionAt = async (now: number) => {
    env = makeEnv(now);
    env.seedStreams(streamOf('active'));
    env.seedStudents(studentState('active', { studySessions: [autoClosed()] }));
    return expectOk(await ask())[0]?.student.session;
  };

  it('срок не истёк: returnableUntil в session записи', async () => {
    expect((await sessionAt(UNTIL - 1))?.returnableUntil).toBe(UNTIL);
  });

  it('граница срока включительно: в момент returnableUntil окно открыто', async () => {
    expect((await sessionAt(UNTIL))?.returnableUntil).toBe(UNTIL);
  });

  it('срок истёк: returnableUntil нет, итог last остаётся', async () => {
    const session = await sessionAt(UNTIL + 1);

    expect(session).toBeDefined();
    expect(session && 'returnableUntil' in session).toBe(false);
    expect(session?.last?.closedBy).toBe('timeout');
  });
});
