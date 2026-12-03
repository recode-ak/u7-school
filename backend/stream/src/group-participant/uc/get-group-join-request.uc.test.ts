import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import {
  anonymous,
  approvedBy,
  DECLINED,
  LISTED,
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
import { GetGroupJoinRequestUc } from './get-group-join-request.uc';

// Заявка для экрана решения (В4, В10): статус и человек, подавший заявку.
// Видят её те, кто вправе решать (`canDecide`). Старое сообщение открывает
// текущую заявку участника (П-1): адрес — `participantId`.

let env: ReturnType<typeof makeEnv>;

const ask = (
  caller: Caller<StreamUser> = organizer,
  participantId = PARTICIPANT,
) =>
  new GetGroupJoinRequestUc(env.deps, StreamModuleDef).handle(
    { participantId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
});

describe('GetGroupJoinRequestUc', () => {
  it.each([
    ['ждёт решения', PENDING, 'pending'],
    ['одобрена организатором', approvedBy('organizer'), 'approved'],
    ['одобрена по основанию', approvedBy('basis'), 'approved'],
    ['отклонена', DECLINED, 'declined'],
  ] as const)(
    'заявка %s: статус, userId подавшего и момент подачи',
    async (_, request, status) => {
      env.participants.seed(participantState({ request }));

      expect(expectOk(await ask())).toEqual({
        userId: USER,
        status,
        requestedAt: T0,
      });
    },
  );

  it('момент подачи — из заявки, а не момент решения: requestedAt ≠ decidedAt', async () => {
    const requestedAt = T0 - 5_000;
    env.participants.seed(
      participantState({
        request: { ...DECLINED, requestedAt, decidedAt: T0 },
      }),
    );

    expect(expectOk(await ask()).requestedAt).toBe(requestedAt);
  });

  it('читает, не пишет: ничего не записано', async () => {
    env.participants.seed(participantState({ request: PENDING }));

    expectOk(await ask());

    expect(env.participants.saved).toEqual([]);
  });

  it.each([
    ['участника нет', undefined],
    [
      'у участника нет заявки (только вход в обход)',
      participantState({ outsider: LISTED }),
    ],
  ])('%s — GROUP_PARTICIPANT_NOT_FOUND { participantId }', async (_, state) => {
    if (state !== undefined) env.participants.seed(state);

    const error = expectErr(await ask(), 'GROUP_PARTICIPANT_NOT_FOUND');

    expect(error.kind).toBe('not_found');
    expect(error.payload).toEqual({ participantId: PARTICIPANT });
  });

  it('ментор школы не вправе смотреть заявку — ACCESS_DENIED', async () => {
    env.participants.seed(participantState({ request: PENDING }));

    expectErr(await ask(mentor), 'ACCESS_DENIED');
  });

  it('ментор школы и несуществующий участник — всё равно ACCESS_DENIED: существование записи чужому не раскрывается', async () => {
    expectErr(
      await ask(mentor, '99999999-9999-4999-8999-999999999990'),
      'ACCESS_DENIED',
    );
  });

  it('вызывающий — гость: UNAUTHORIZED, ничего не записано', async () => {
    expectErr(await ask(anonymous), 'UNAUTHORIZED');
  });
});
