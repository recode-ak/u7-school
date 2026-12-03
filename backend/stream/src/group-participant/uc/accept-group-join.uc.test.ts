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
  EXCLUDED,
  eventsOf,
  LISTED,
  makeEnv,
  PARTICIPANT,
  participantState,
  withSchool,
} from '../group-participant-uc.fixture';
import { AcceptGroupJoinUc } from './accept-group-join.uc';

// Вступление в группу студентов: команда сигнала сообщества `joined`. Ветки
// решения (основания, принятый организатором, повтор) — в тестах
// `GroupAdmissionDcs` и `GroupParticipantAr`; здесь — своя ответственность UC:
// что читается (записи и роли вступившего, запись участника), создаётся ли
// участник, что регистрируется в UoW, кто вызывает. `userId` нет — до Ф5.2 у
// сигнала ещё `strangers`: профиль не заведён, участника не создать.

let env: ReturnType<typeof makeEnv>;

const ask = (
  input: { userId?: string } = {},
  caller: typeof system | typeof mentor = system,
  school: Parameters<typeof withSchool>[1] = {},
) =>
  new AcceptGroupJoinUc(withSchool(env, school), StreamModuleDef).handle(
    input,
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
});

describe('AcceptGroupJoinUc', () => {
  it('без userId — пустой успех: ни записей студентов, ни участника не читают и не пишут', async () => {
    expect(expectOk(await ask())).toEqual({});

    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('основания нет, участника нет: создаётся участник по id человека, вход в обход записан, событие outsiderJoined', async () => {
    env.seedStudents();

    expect(expectOk(await ask({ userId: USER }))).toEqual({});

    expect(env.participants.saved).toEqual([
      {
        uuid: PARTICIPANT,
        userId: USER,
        outsider: { since: T0 },
        createdAt: T0,
        updatedAt: T0,
        version: 1,
      },
    ]);
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.outsiderJoined',
        { participantId: PARTICIPANT, userId: USER },
      ],
    ]);
  });

  it('основание есть (живая запись), участника нет: тишина, участник не создаётся', async () => {
    env.seedStudents(studentState('active'));

    expectOk(await ask({ userId: USER }));

    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('роли школы читаются портом по userId вступившего: роль — основание, тишина', async () => {
    env.seedStudents();
    const asked: string[] = [];

    expectOk(
      await ask({ userId: USER }, system, {
        rolesOf: (userId) => {
          asked.push(userId);
          return ['ORGANIZER'];
        },
      }),
    );

    expect(asked).toEqual([USER]);
    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('участник уже в списке и не исключён: запись не пишется, события нет (повтор сигнала)', async () => {
    env.seedStudents();
    env.participants.seed(participantState({ outsider: LISTED }));

    expectOk(await ask({ userId: USER }));

    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('участник исключён и вошёл снова: запись обновляется (не создаётся заново), version 1, событие повторяется', async () => {
    env.seedStudents();
    env.participants.seed(participantState({ outsider: EXCLUDED }));

    expectOk(await ask({ userId: USER }));

    expect(env.participants.saved).toHaveLength(1);
    expect(env.participants.saved[0]).toMatchObject({
      uuid: PARTICIPANT,
      outsider: { since: T0 },
      version: 1,
    });
    expect(eventsOf(env)).toHaveLength(1);
  });

  it('запись участника учитывается: принятый организатором — основание, тишина', async () => {
    env.seedStudents();
    env.participants.seed(
      participantState({ request: approvedBy('organizer') }),
    );

    expectOk(await ask({ userId: USER }));

    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('не-system вызывающий не допущен — UNAUTHORIZED, ничего не записано', async () => {
    env.seedStudents();

    const res = await ask({ userId: USER }, mentor);

    expect(expectErr(res, 'UNAUTHORIZED').payload).toEqual({
      callerKind: 'user',
    });
    expect(env.participants.saved).toEqual([]);
  });
});
