import { beforeEach, describe, expect, it } from 'bun:test';
import {
  NoticeLingeringRequestsJobDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream';
import { Trace } from 'dmg-core/app';
import { expectOk } from 'dmg-core/testing';
import {
  eventsOf,
  makeEnv,
  OTHER_PARTICIPANT,
  OTHER_USER,
  PARTICIPANT,
  participantState,
  T0,
  THIRD_PARTICIPANT,
  THIRD_USER,
  USER,
} from '../group-participant-uc.fixture';
import { NoticeLingeringRequestsJob } from './notice-lingering-requests.job';

// Job «сказать о долгой заявке»: отбор «пора» — в `GroupParticipantAr.noticeLinger`
// (его ветки — тест Ar); здесь — проводка: ждущие из репозитория, одно «сейчас»
// на прогон, запись только изменённых, повторный прогон молчит.

const DAY = 24 * 60 * 60 * 1000;
const NOW = T0 + 10 * DAY;
const LINGERED = 'stream.group-participant.joinRequestLingered';

let env: ReturnType<typeof makeEnv>;

/** Прогон Job в момент `at`. */
const sweepAt = async (at: number) => {
  env.ctx.setNow(at);
  return expectOk(
    await new NoticeLingeringRequestsJob(env.deps, StreamModuleDef).handle(
      Trace.forJob(NoticeLingeringRequestsJobDef),
    ),
  );
};

beforeEach(() => {
  env = makeEnv();
});

describe('NoticeLingeringRequestsJob', () => {
  it('из трёх ждущих событие и пометка — только у старше порога без пометки; повторный прогон тем же «сейчас» молчит', async () => {
    env.participants.seed(
      participantState({
        request: { status: 'pending', requestedAt: NOW - 4 * DAY },
      }),
      participantState({
        uuid: OTHER_PARTICIPANT,
        userId: OTHER_USER,
        request: { status: 'pending', requestedAt: NOW - 2 * DAY },
      }),
      participantState({
        uuid: THIRD_PARTICIPANT,
        userId: THIRD_USER,
        request: {
          status: 'pending',
          requestedAt: NOW - 5 * DAY,
          lingerNoticedAt: NOW - DAY,
        },
      }),
    );

    expect(await sweepAt(NOW)).toEqual({ processed: 3, failed: 0 });

    expect(eventsOf(env)).toEqual([
      [LINGERED, { participantId: PARTICIPANT, userId: USER }],
    ]);
    expect(env.participants.saved).toHaveLength(1);
    expect(
      env.participants.restoredOrThrow(PARTICIPANT).snapshot().request,
    ).toStrictEqual({
      status: 'pending',
      requestedAt: NOW - 4 * DAY,
      lingerNoticedAt: NOW,
    });

    expect(await sweepAt(NOW)).toEqual({ processed: 3, failed: 0 });

    expect(eventsOf(env)).toHaveLength(1);
    expect(env.participants.saved).toHaveLength(1);
  });

  it('ждущих нет: прогон пуст, без ошибок и записей', async () => {
    env.participants.seed(
      participantState({
        request: {
          status: 'declined',
          requestedAt: NOW - 9 * DAY,
          decidedAt: NOW - 8 * DAY,
        },
      }),
    );

    expect(await sweepAt(NOW)).toEqual({ processed: 0, failed: 0 });

    expect(eventsOf(env)).toEqual([]);
    expect(env.participants.saved).toEqual([]);
  });
});
