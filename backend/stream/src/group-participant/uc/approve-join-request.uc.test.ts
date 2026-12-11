import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import {
  DECLINED,
  eventsOf,
  makeEnv,
  mentor,
  organizer,
  PARTICIPANT,
  PENDING,
  participantState,
  REQ,
  T0,
  USER,
} from '../group-participant-uc.fixture';
import { ApproveJoinRequestUc } from './approve-join-request.uc';

// Организатор принимает заявку: права — `GroupParticipantPolicy.canDecide`
// (её тест), переход — `GroupParticipantAr.approve` (его тест); здесь — вызов
// Policy, загрузка участника по `participantId`, отказы, запись в UoW.

let env: ReturnType<typeof makeEnv>;

const ask = (
  caller: Caller<StreamUser> = organizer,
  participantId = PARTICIPANT,
) =>
  new ApproveJoinRequestUc(env.deps, StreamModuleDef).handle(
    { participantId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.ctx.setNow(T0 + 60_000);
  env.participants.seed(participantState({ request: PENDING }));
});

describe('ApproveJoinRequestUc', () => {
  it('организатор школы принимает заявку: approved/organizer, decidedAt — сейчас, событие joinApproved(organizer)', async () => {
    expect(expectOk(await ask())).toEqual({});

    expect(env.participants.saved).toHaveLength(1);
    expect(env.participants.saved[0]).toMatchObject({
      uuid: PARTICIPANT,
      userId: USER,
      request: {
        status: 'approved',
        by: 'organizer',
        requestedAt: T0,
        decidedAt: T0 + 60_000,
      },
      version: 1,
    });
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.joinApproved',
        { participantId: PARTICIPANT, by: 'organizer', userId: USER },
      ],
    ]);
  });

  it('участника с таким id нет — GROUP_PARTICIPANT_NOT_FOUND { participantId }, ничего не записано', async () => {
    const missing = '99999999-9999-4999-8999-999999999990';

    const error = expectErr(
      await ask(organizer, missing),
      'GROUP_PARTICIPANT_NOT_FOUND',
    );

    expect(error.payload).toEqual({ participantId: missing });
    expect(env.participants.saved).toEqual([]);
  });

  it('заявка уже решена — ошибка Ar GROUP_PARTICIPANT_REQUEST_NOT_PENDING, запись не пишется', async () => {
    env.participants.seed(participantState({ request: DECLINED }));

    expectErr(await ask(), 'GROUP_PARTICIPANT_REQUEST_NOT_PENDING');

    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('ментор школы не вправе решать — ACCESS_DENIED, ничего не записано; несуществующему участнику тоже ACCESS_DENIED: существование записи чужому не раскрывается', async () => {
    expectErr(await ask(mentor), 'ACCESS_DENIED');
    expectErr(
      await ask(mentor, '99999999-9999-4999-8999-999999999990'),
      'ACCESS_DENIED',
    );

    expect(env.participants.saved).toEqual([]);
  });
});
