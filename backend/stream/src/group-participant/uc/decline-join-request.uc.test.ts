import { beforeEach, describe, expect, it } from 'bun:test';
import {
  DeclineJoinRequestUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import { expectErr, expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import type { StreamUser } from '../../stream.module';
import {
  approvedBy,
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
import { DeclineJoinRequestUc } from './decline-join-request.uc';

// Организатор отклоняет заявку, возможно со словом: событие `joinDeclined`
// ждут реакция `decline` и уведомление подавшему. Права и переход — тесты
// Policy и `GroupParticipantAr.decline`; здесь — вызов Policy, загрузка по
// `participantId`, разбор слова на входе (обрезка, предел), отказы, запись
// в UoW.

let env: ReturnType<typeof makeEnv>;

const ask = (
  caller: Caller<StreamUser> = organizer,
  participantId = PARTICIPANT,
) =>
  new DeclineJoinRequestUc(env.deps, StreamModuleDef).handle(
    { participantId },
    caller,
    REQ,
  );

beforeEach(() => {
  env = makeEnv();
  env.ctx.setNow(T0 + 60_000);
  env.participants.seed(participantState({ request: PENDING }));
});

describe('DeclineJoinRequestUc', () => {
  it('организатор школы отклоняет заявку: declined, decidedAt — сейчас, событие joinDeclined', async () => {
    expect(expectOk(await ask())).toEqual({});

    expect(env.participants.saved).toHaveLength(1);
    expect(env.participants.saved[0]).toMatchObject({
      uuid: PARTICIPANT,
      userId: USER,
      request: {
        status: 'declined',
        requestedAt: T0,
        decidedAt: T0 + 60_000,
      },
      version: 1,
    });
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.joinDeclined',
        { participantId: PARTICIPANT, userId: USER },
      ],
    ]);
  });

  // Вход UC разбирает схема `DeclineJoinRequestUcDef.input` (транспорт
  // отдаёт в `handle` уже разобранное): слово проходит через неё.
  const parsed = (note: string) =>
    v.safeParse(DeclineJoinRequestUcDef.input, {
      participantId: PARTICIPANT,
      note,
    });
  const askWith = async (note: string) => {
    const input = parsed(note);
    expect(input.success).toBe(true);
    return new DeclineJoinRequestUc(env.deps, StreamModuleDef).handle(
      input.output as Parameters<DeclineJoinRequestUc['handle']>[0],
      organizer,
      REQ,
    );
  };

  it('слово с пробелами по краям записано обрезанным — в заявке и в событии', async () => {
    expectOk(await askWith('  Набор в январе  '));

    expect(env.participants.saved[0]).toMatchObject({
      request: { status: 'declined', note: 'Набор в январе' },
    });
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.joinDeclined',
        { participantId: PARTICIPANT, userId: USER, note: 'Набор в январе' },
      ],
    ]);
  });

  it('слово из одних пробелов — как без слова: поля note нет', async () => {
    expectOk(await askWith('   '));

    expect(env.participants.saved[0]?.request).not.toHaveProperty('note');
    expect(eventsOf(env)).toEqual([
      [
        'stream.group-participant.joinDeclined',
        { participantId: PARTICIPANT, userId: USER },
      ],
    ]);
  });

  it('слово ровно в 500 знаков принимается, 501 — отказ входа', () => {
    expect(parsed('я'.repeat(500)).success).toBe(true);
    expect(parsed('я'.repeat(501)).success).toBe(false);
    expect(env.participants.saved).toEqual([]);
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
    env.participants.seed(
      participantState({ request: approvedBy('organizer') }),
    );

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
