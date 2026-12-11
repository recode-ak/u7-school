import { beforeEach, describe, expect, it } from 'bun:test';
import { StreamModuleDef } from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { studentState } from '../../student/uc/student-uc.fixture';
import {
  eventsOf,
  KEPT,
  LISTED,
  makeEnv,
  mentor,
  organizer,
  PARTICIPANT,
  participantState,
  REQ,
  T0,
  withSchool,
} from '../group-participant-uc.fixture';
import { KeepOutsiderUc } from './keep-outsider.uc';

// Организатор оставляет участника без основания в группе. Проводка — копия
// `excludeOutsider`: основания по человеку участника считает `GroupBasesDqs`
// (ветки — его тест и тест исключения), состояние — `GroupParticipantAr.keep`
// (отказы — тест Ar); здесь — запись в UoW, событие, собственные отказы и Policy.

let env: ReturnType<typeof makeEnv>;

const MISSING = '99999999-9999-4999-8999-999999999990';

const ask = (
  caller: Caller<StreamUser> = organizer,
  participantId = PARTICIPANT,
) =>
  new KeepOutsiderUc(withSchool(env), StreamModuleDef).handle(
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

describe('KeepOutsiderUc', () => {
  it('организатор школы оставляет участника: keptAt — сейчас, событие outsiderKept, запись в UoW', async () => {
    expect(expectOk(await ask())).toEqual({});

    expect(env.participants.saved).toHaveLength(1);
    expect(env.participants.saved[0]).toMatchObject({
      uuid: PARTICIPANT,
      outsider: { since: T0, keptAt: T0 + 60_000 },
      version: 1,
    });
    expect(eventsOf(env)).toEqual([
      ['stream.group-participant.outsiderKept', { participantId: PARTICIPANT }],
    ]);
  });

  it('участника с таким id нет — GROUP_PARTICIPANT_NOT_FOUND { participantId }', async () => {
    const error = expectErr(
      await ask(organizer, MISSING),
      'GROUP_PARTICIPANT_NOT_FOUND',
    );

    expect(error.payload).toEqual({ participantId: MISSING });
    expect(env.participants.saved).toEqual([]);
  });

  it('уже оставлен — GROUP_PARTICIPANT_NOT_OUTSIDER, запись не пишется, событий нет', async () => {
    env.participants.seed(participantState({ outsider: KEPT }));

    expectErr(await ask(), 'GROUP_PARTICIPANT_NOT_OUTSIDER');

    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('у участника живая запись студента — GROUP_PARTICIPANT_HAS_BASIS: основания по человеку участника, а не вызывающего', async () => {
    env.seedStudents(studentState('active'));

    expectErr(await ask(), 'GROUP_PARTICIPANT_HAS_BASIS');

    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('ментор школы не вправе решать — ACCESS_DENIED, ничего не записано; несуществующему участнику тоже ACCESS_DENIED: существование записи чужому не раскрывается', async () => {
    expectErr(await ask(mentor), 'ACCESS_DENIED');
    expectErr(await ask(mentor, MISSING), 'ACCESS_DENIED');

    expect(env.participants.saved).toEqual([]);
  });
});
