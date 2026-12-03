import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import {
  USER as STUDYING_USER,
  studentState,
} from '../../student/uc/student-uc.fixture';
import {
  anonymous,
  EXCLUDED,
  LISTED,
  makeEnv,
  mentor,
  OTHER_PARTICIPANT,
  OTHER_USER,
  organizer,
  PARTICIPANT,
  participantState,
  REQ,
  T0,
  THIRD_PARTICIPANT,
  THIRD_USER,
  withSchool,
} from '../group-participant-uc.fixture';
import { ListGroupOutsidersUc } from './list-group-outsiders.uc';

// «Участники без основания» (В4, В10, UI-38): `key` — participantId, `userId`,
// `since`. Кто виден (исключённые, вышедшие, принятые организатором), —
// `GroupOutsidersDqs` и её тест; здесь — своя ответственность UC: кого
// грузить (участников со входом в обход), чьи записи и роли читать (каждого
// кандидата — свои), вызов Policy.

let env: ReturnType<typeof makeEnv>;

const ask = (
  caller: Caller<StreamUser> = organizer,
  school: Parameters<typeof withSchool>[1] = {},
) =>
  new ListGroupOutsidersUc(withSchool(env, school), StreamModuleDef).handle(
    {},
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.seedStudents();
});

describe('ListGroupOutsidersUc', () => {
  it('основания нет: строка со своим key = participantId, userId и since', async () => {
    env.participants.seed(participantState({ outsider: LISTED }));

    expect(expectOk(await ask())).toEqual([
      { key: PARTICIPANT, userId: STUDYING_USER, since: T0 },
    ]);
  });

  it('основания считаются по каждому кандидату: у одного запись студента, у другого роль школы — их нет в списке, третий виден', async () => {
    env.seedStudents(studentState('active'));
    env.participants.seed(
      participantState({ outsider: LISTED }),
      participantState({
        uuid: OTHER_PARTICIPANT,
        userId: OTHER_USER,
        outsider: LISTED,
      }),
      participantState({
        uuid: THIRD_PARTICIPANT,
        userId: THIRD_USER,
        outsider: LISTED,
      }),
    );

    const res = await ask(organizer, {
      rolesOf: (userId) => (userId === OTHER_USER ? ['MENTOR'] : []),
    });

    expect(expectOk(res)).toEqual([
      { key: THIRD_PARTICIPANT, userId: THIRD_USER, since: T0 },
    ]);
  });

  it('участников со входом в обход нет — пустой список; исключённый не показывается', async () => {
    expect(expectOk(await ask())).toEqual([]);

    env.participants.seed(participantState({ outsider: EXCLUDED }));

    expect(expectOk(await ask())).toEqual([]);
  });

  it('читает, не пишет: ничего не записано', async () => {
    env.participants.seed(participantState({ outsider: LISTED }));

    expect(expectOk(await ask())).toHaveLength(1);
    expect(env.participants.saved).toEqual([]);
  });

  it('ментор школы не вправе смотреть список — ACCESS_DENIED', async () => {
    expectErr(await ask(mentor), 'ACCESS_DENIED');
  });

  it('вызывающий — гость: UNAUTHORIZED, ничего не записано', async () => {
    expectErr(await ask(anonymous), 'UNAUTHORIZED');
  });
});
