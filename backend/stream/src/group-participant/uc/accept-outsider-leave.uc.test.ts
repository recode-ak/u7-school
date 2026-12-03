import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import {
  EXCLUDED,
  eventsOf,
  LISTED,
  makeEnv,
  mentor,
  PARTICIPANT,
  PENDING,
  participantState,
  REQ,
  system,
  T0,
  USER,
} from '../group-participant-uc.fixture';
import { AcceptOutsiderLeaveUc } from './accept-outsider-leave.uc';

// Второй сигнал `left` (В4): вышел из группы — человек уходит из «Участников
// без основания», событий нет. Что именно убирается, — `GroupParticipantAr.noteLeft`;
// здесь — поиск участника по id человека, пустой успех без записи, запись в UoW.

let env: ReturnType<typeof makeEnv>;

const ask = (caller: typeof system | typeof mentor = system) =>
  new AcceptOutsiderLeaveUc(env.deps, StreamModuleDef).handle(
    { userId: USER },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.ctx.setNow(T0 + 60_000);
});

describe('AcceptOutsiderLeaveUc', () => {
  it.each([
    ['в списке', LISTED],
    ['исключён', EXCLUDED],
  ])(
    'вышел вошедший в обход (%s): вход убран и записан, событий нет',
    async (_, outsider) => {
      env.participants.seed(participantState({ outsider }));

      expect(expectOk(await ask())).toEqual({});

      expect(env.participants.saved).toHaveLength(1);
      expect(env.participants.saved[0]).toMatchObject({
        uuid: PARTICIPANT,
        userId: USER,
        version: 1,
        updatedAt: T0 + 60_000,
      });
      expect(env.participants.saved[0]).not.toHaveProperty('outsider');
      expect(eventsOf(env)).toEqual([]);
    },
  );

  it('участника нет — пустой успех, участник не создаётся', async () => {
    expect(expectOk(await ask())).toEqual({});

    expect(env.participants.saved).toEqual([]);
  });

  it('входа в обход не было (есть заявка) — пустой успех, запись не пишется', async () => {
    env.participants.seed(participantState({ request: PENDING }));

    expectOk(await ask());

    expect(env.participants.saved).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED', async () => {
    env.participants.seed(participantState({ outsider: LISTED }));

    const res = await ask(mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
    expect(env.participants.saved).toEqual([]);
  });
});
