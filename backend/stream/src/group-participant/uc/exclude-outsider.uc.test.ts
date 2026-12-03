import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { studentState } from '../../student/uc/student-uc.fixture';
import {
  anonymous,
  approvedBy,
  EXCLUDED,
  eventsOf,
  LISTED,
  makeEnv,
  mentor,
  organizer,
  PARTICIPANT,
  participantState,
  REQ,
  T0,
  USER,
  withSchool,
} from '../group-participant-uc.fixture';
import { ExcludeOutsiderUc } from './exclude-outsider.uc';

// Организатор исключает постороннего из группы (В4, П-8). Основания считает
// `GroupBasesDqs` (ветки — его тест), состояние — `GroupParticipantAr.exclude`;
// здесь — чьи записи и роли читаются (участника, а не вызывающего), две
// собственные ошибки, вызов Policy, запись в UoW.

let env: ReturnType<typeof makeEnv>;

const ask = (
  caller: Caller<StreamUser> = organizer,
  school: Parameters<typeof withSchool>[1] = {},
  participantId = PARTICIPANT,
) =>
  new ExcludeOutsiderUc(withSchool(env, school), StreamModuleDef).handle(
    { participantId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.ctx.setNow(T0 + 60_000);
  env.seedStudents();
  env.participants.seed(participantState({ outsider: LISTED }));
});

describe('ExcludeOutsiderUc', () => {
  it('организатор школы исключает постороннего: excludedAt — сейчас, событие outsiderExcluded', async () => {
    expect(expectOk(await ask())).toEqual({});

    expect(env.participants.saved).toHaveLength(1);
    expect(env.participants.saved[0]).toMatchObject({
      uuid: PARTICIPANT,
      outsider: { since: T0, excludedAt: T0 + 60_000 },
      version: 1,
    });
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.outsiderExcluded',
        { participantId: PARTICIPANT },
      ],
    ]);
  });

  it('участника с таким id нет — GROUP_PARTICIPANT_NOT_FOUND { participantId }', async () => {
    const missing = '99999999-9999-4999-8999-999999999990';

    const error = expectErr(
      await ask(organizer, {}, missing),
      'GROUP_PARTICIPANT_NOT_FOUND',
    );

    expect(error.payload).toEqual({ participantId: missing });
    expect(env.participants.saved).toEqual([]);
  });

  it.each([
    ['входа в обход нет', participantState()],
    ['уже исключён', participantState({ outsider: EXCLUDED })],
  ])(
    '%s — GROUP_PARTICIPANT_NOT_OUTSIDER, запись не пишется',
    async (_, state) => {
      env.participants.seed(state);

      expectErr(await ask(), 'GROUP_PARTICIPANT_NOT_OUTSIDER');

      expect(env.participants.saved).toEqual([]);
      expect(eventsOf(env)).toEqual([]);
    },
  );

  it('у участника появилась живая запись студента — GROUP_PARTICIPANT_HAS_BASIS: записи читаются по userId участника, а не вызывающего', async () => {
    env.seedStudents(studentState('active'));

    const error = expectErr(await ask(), 'GROUP_PARTICIPANT_HAS_BASIS');

    expect(error.kind).toBe('conflict');
    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('роль школы у участника — HAS_BASIS: роли спрашиваются у порта по userId участника', async () => {
    const asked: string[] = [];

    expectErr(
      await ask(organizer, {
        rolesOf: (userId) => {
          asked.push(userId);
          return ['MENTOR'];
        },
      }),
      'GROUP_PARTICIPANT_HAS_BASIS',
    );

    expect(asked).toEqual([USER]);
  });

  it('принятый организатором — основание (П-8): исключить нельзя, HAS_BASIS', async () => {
    env.participants.seed(
      participantState({ outsider: LISTED, request: approvedBy('organizer') }),
    );

    expectErr(await ask(), 'GROUP_PARTICIPANT_HAS_BASIS');

    expect(env.participants.saved).toEqual([]);
  });

  it('ментор школы не вправе исключать — ACCESS_DENIED, ничего не записано', async () => {
    expectErr(await ask(mentor), 'ACCESS_DENIED');

    expect(env.participants.saved).toEqual([]);
  });

  it('ментор школы и несуществующий участник — всё равно ACCESS_DENIED: существование записи чужому не раскрывается', async () => {
    expectErr(
      await ask(mentor, {}, '99999999-9999-4999-8999-999999999990'),
      'ACCESS_DENIED',
    );
  });

  it('вызывающий — гость: UNAUTHORIZED, ничего не записано', async () => {
    expectErr(await ask(anonymous), 'UNAUTHORIZED');
    expect(env.participants.saved).toEqual([]);
  });
});
