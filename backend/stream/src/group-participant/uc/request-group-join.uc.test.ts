import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import { expectErr, expectOk } from 'dmg-core/testing';
import {
  mentor,
  REQ,
  studentState,
  system,
  T0,
  USER,
} from '../../student/uc/student-uc.fixture';
import {
  approvedBy,
  DECLINED,
  eventsOf,
  makeEnv,
  PARTICIPANT,
  PENDING,
  participantState,
  withSchool,
} from '../group-participant-uc.fixture';
import { RequestGroupJoinUc } from './request-group-join.uc';

// Заявка на вход в группу студентов: команда сигнала сообщества `requested`
// (В4). Решение «одобрить сама / ждёт организатора» — `GroupAdmissionDcs`,
// переходы — `GroupParticipantAr` (их тесты); здесь — своя ответственность UC:
// что читается (записи и роли подавшего, запись участника), создание участника,
// запись в UoW, кто вызывает. Профиль подавшего заводит `TelegramGuests` (В6),
// поэтому `userId` обязателен.

let env: ReturnType<typeof makeEnv>;

const ask = (
  caller: typeof system | typeof mentor = system,
  school: Parameters<typeof withSchool>[1] = {},
) =>
  new RequestGroupJoinUc(withSchool(env, school), StreamModuleDef).handle(
    { userId: USER },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.seedStudents();
});

describe('RequestGroupJoinUc', () => {
  it('основания нет, участника нет: создаётся участник, заявка ждёт решения, событие joinRequested', async () => {
    expect(expectOk(await ask())).toEqual({});

    expect(env.participants.saved).toEqual([
      {
        uuid: PARTICIPANT,
        userId: USER,
        request: PENDING,
        createdAt: T0,
        updatedAt: T0,
        version: 1,
      },
    ]);
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.joinRequested',
        { participantId: PARTICIPANT, userId: USER },
      ],
    ]);
  });

  it('основание есть (запись студента): заявка одобрена сама, событие joinApproved(basis)', async () => {
    env.seedStudents(studentState('enrolled'));

    expectOk(await ask());

    expect(env.participants.saved[0]?.request).toEqual({
      status: 'approved',
      by: 'basis',
      requestedAt: T0,
      decidedAt: T0,
    });
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.joinApproved',
        { participantId: PARTICIPANT, by: 'basis' },
      ],
    ]);
  });

  it('роль школы — основание: роли читаются портом по userId подавшего', async () => {
    const asked: string[] = [];

    expectOk(
      await ask(system, {
        rolesOf: (userId) => {
          asked.push(userId);
          return ['MENTOR'];
        },
      }),
    );

    expect(asked).toEqual([USER]);
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.joinApproved',
        { participantId: PARTICIPANT, by: 'basis' },
      ],
    ]);
  });

  it('заявка уже ждёт решения: запись не пишется, события нет', async () => {
    env.participants.seed(participantState({ request: PENDING }));

    expectOk(await ask());

    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('после отклонения: запись участника обновляется (не создаётся заново), заявка снова ждёт, version 1', async () => {
    env.participants.seed(participantState({ request: DECLINED }));

    expectOk(await ask());

    expect(env.participants.saved).toHaveLength(1);
    expect(env.participants.saved[0]).toMatchObject({
      uuid: PARTICIPANT,
      request: PENDING,
      version: 1,
    });
  });

  it('запись участника учитывается: принятый организатором — основание, заявка одобряется сама', async () => {
    env.participants.seed(
      participantState({ request: approvedBy('organizer') }),
    );

    expectOk(await ask());

    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.joinApproved',
        { participantId: PARTICIPANT, by: 'organizer' },
      ],
    ]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED, ничего не записано', async () => {
    const res = await ask(mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
    expect(env.participants.saved).toEqual([]);
  });
});
