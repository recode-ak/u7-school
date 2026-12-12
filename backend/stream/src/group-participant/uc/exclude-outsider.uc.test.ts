import { beforeEach, describe, expect, it } from 'bun:test';
import {
  ExcludeOutsiderUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import type { StreamUser } from '../../stream.module';
import { studentState } from '../../student/uc/student-uc.fixture';
import {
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

// Организатор исключает постороннего из группы. Основания считает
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
        { participantId: PARTICIPANT, userId: USER },
      ],
    ]);
  });

  // Вход UC разбирает схема `ExcludeOutsiderUcDef.input` (транспорт отдаёт в
  // `handle` уже разобранное): слово проходит через неё.
  const parsed = (note: string) =>
    v.safeParse(ExcludeOutsiderUcDef.input, {
      participantId: PARTICIPANT,
      note,
    });
  const askWith = async (note: string) => {
    const input = parsed(note);
    expect(input.success).toBe(true);
    return new ExcludeOutsiderUc(withSchool(env, {}), StreamModuleDef).handle(
      input.output as Parameters<ExcludeOutsiderUc['handle']>[0],
      organizer,
      REQ,
    );
  };

  it('слово с пробелами по краям записано обрезанным — в записи и в событии', async () => {
    expectOk(await askWith('  Поток закончился в мае  '));

    expect(env.participants.saved[0]).toMatchObject({
      outsider: { excludedAt: T0 + 60_000, note: 'Поток закончился в мае' },
    });
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.outsiderExcluded',
        {
          participantId: PARTICIPANT,
          userId: USER,
          note: 'Поток закончился в мае',
        },
      ],
    ]);
  });

  it('слово из одних пробелов — как без слова: поля note нет', async () => {
    expectOk(await askWith('   '));

    expect(env.participants.saved[0]?.outsider).not.toHaveProperty('note');
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.outsiderExcluded',
        { participantId: PARTICIPANT, userId: USER },
      ],
    ]);
  });

  it('слово ровно в 500 знаков принимается, 501 — отказ входа', () => {
    expect(parsed('я'.repeat(500)).success).toBe(true);
    expect(parsed('я'.repeat(501)).success).toBe(false);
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

  it('уже исключён — ошибка Ar GROUP_PARTICIPANT_NOT_OUTSIDER, запись не пишется', async () => {
    env.participants.seed(participantState({ outsider: EXCLUDED }));

    expectErr(await ask(), 'GROUP_PARTICIPANT_NOT_OUTSIDER');

    expect(env.participants.saved).toEqual([]);
    expect(eventsOf(env)).toEqual([]);
  });

  it('у участника появилась живая запись студента — GROUP_PARTICIPANT_HAS_BASIS: записи читаются по userId участника, а не вызывающего', async () => {
    env.seedStudents(studentState('active'));

    expectErr(await ask(), 'GROUP_PARTICIPANT_HAS_BASIS');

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

  it('принятый организатором — основание: исключить нельзя, HAS_BASIS', async () => {
    env.participants.seed(
      participantState({ outsider: LISTED, request: approvedBy('organizer') }),
    );

    expectErr(await ask(), 'GROUP_PARTICIPANT_HAS_BASIS');

    expect(env.participants.saved).toEqual([]);
  });

  it('ментор школы не вправе исключать — ACCESS_DENIED, ничего не записано; несуществующему участнику тоже ACCESS_DENIED: существование записи чужому не раскрывается', async () => {
    expectErr(await ask(mentor), 'ACCESS_DENIED');
    expectErr(
      await ask(mentor, {}, '99999999-9999-4999-8999-999999999990'),
      'ACCESS_DENIED',
    );

    expect(env.participants.saved).toEqual([]);
  });
});
