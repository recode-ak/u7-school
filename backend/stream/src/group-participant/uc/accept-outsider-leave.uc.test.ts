import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectOk } from 'dmg-core/testing';
import {
  eventsOf,
  LISTED,
  makeEnv,
  type mentor,
  PARTICIPANT,
  PENDING,
  participantState,
  REQ,
  system,
  T0,
  USER,
} from '../group-participant-uc.fixture';
import { AcceptOutsiderLeaveUc } from './accept-outsider-leave.uc';

// Второй сигнал `left`: вышел из группы — человек уходит из «Участников
// без основания». Что именно убирается, — `GroupParticipantAr.noteLeft`;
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
  it('вышел вошедший в обход: вход убран и записан, опубликовано outsiderLeft', async () => {
    env.participants.seed(participantState({ outsider: LISTED }));

    expect(expectOk(await ask())).toEqual({});

    expect(env.participants.saved).toHaveLength(1);
    expect(env.participants.saved[0]).toMatchObject({
      uuid: PARTICIPANT,
      userId: USER,
      version: 1,
      updatedAt: T0 + 60_000,
    });
    expect(env.participants.saved[0]).not.toHaveProperty('outsider');
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.outsiderLeft',
        { participantId: PARTICIPANT, userId: USER },
      ],
    ]);
  });

  it('участника нет — пустой успех, участник не создаётся', async () => {
    expect(expectOk(await ask())).toEqual({});

    expect(env.participants.saved).toEqual([]);
  });

  it('входа в обход не было (есть заявка) — пустой успех, запись не пишется', async () => {
    env.participants.seed(participantState({ request: PENDING }));

    expectOk(await ask());

    expect(env.participants.saved).toEqual([]);
  });
});
