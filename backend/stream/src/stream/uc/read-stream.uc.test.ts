import { beforeEach, describe, expect, it } from 'bun:test';
import type { StreamState } from '@u7-scl/domain/stream';
import {
  type ListStreamsUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import type { Caller } from 'dmg-core';
import type { ParsedInputOf } from 'dmg-core/app';
import { expectErr, expectOk } from 'dmg-core/testing';
import type { StreamUser } from '../../stream.module';
import { GetStreamUc } from './get-stream.uc';
import { GetStreamMembersUc } from './get-stream-members.uc';
import { GetStreamPresenceUc } from './get-stream-presence.uc';
import { ListStreamsUc } from './list-streams.uc';
import {
  admin,
  anonymous,
  MENTOR_ID,
  makeEnv,
  mentor,
  organizer,
  otherMentor,
  REQ,
  SCHOOL,
  STREAM,
  state,
  student,
  system,
  T0,
} from './stream-uc.fixture';

// Перенос `get-stream-uc`, `list-streams-uc`, `stream-in-proc-facade` (getMembers),
// `get-stream-members.uc`: чтение открыто всем (allowAll), включая гостя;
// ключ записи в ответ не попадает.

let env: ReturnType<typeof makeEnv>;
beforeEach(() => {
  env = makeEnv();
});

const U1 = '11111111-1111-4111-8111-111111111111';
const U2 = '22222222-2222-4222-8222-222222222222';
const U3 = '33333333-3333-4333-8333-333333333334';

describe('GetStreamUc', () => {
  const uc = () => new GetStreamUc(env.deps, StreamModuleDef);
  beforeEach(() =>
    env.streams.seed(state('active', { title: 'Тестовый поток' })),
  );

  it('возвращает поток по streamId (даты — числа)', async () => {
    const view = expectOk(
      await uc().handle({ streamId: STREAM }, student, REQ),
    );

    expect(view).toMatchObject({
      uuid: STREAM,
      title: 'Тестовый поток',
      status: 'active',
      mentorId: MENTOR_ID,
      schoolId: SCHOOL,
    });
    expect(typeof view.startDate).toBe('number');
  });

  it('нет потока — STREAM_NOT_FOUND { streamId }', async () => {
    const other = '99999999-9999-4999-8999-999999999999';

    const error = expectErr(
      await uc().handle({ streamId: other }, student, REQ),
      'STREAM_NOT_FOUND',
    );

    expect(error.payload).toEqual({ streamId: other });
  });

  it.each([
    ['ментор потока', mentor, true],
    ['админ', admin, true],
    ['чужой ментор', otherMentor, false],
    ['студент', student, false],
    ['гость', anonymous, false],
  ] as const)('canManage для: %s — %s', async (_, caller, expected) => {
    const view = expectOk(await uc().handle({ streamId: STREAM }, caller, REQ));

    expect(view.canManage).toBe(expected);
  });

  it('кодовое слово не отдаётся: requiresEnrollmentKey вместо enrollmentKey (С1)', async () => {
    env.streams.seed(state('active', { enrollmentKey: 'секрет' }));

    const view = expectOk(
      await uc().handle({ streamId: STREAM }, student, REQ),
    );

    expect('enrollmentKey' in view).toBe(false);
    expect(view.requiresEnrollmentKey).toBe(true);
  });
});

describe('GetStreamUc — слово не отдаётся и управляющему', () => {
  const uc = () => new GetStreamUc(env.deps, StreamModuleDef);
  beforeEach(() =>
    env.streams.seed(state('enrollment', { enrollmentKey: 'секрет' })),
  );

  it.each([
    ['ментор потока', mentor],
    ['организатор школы', organizer],
    ['админ', admin],
  ] as const)(
    '%s: ключа нет, есть признак requiresEnrollmentKey',
    async (_, caller) => {
      const view = expectOk(
        await uc().handle({ streamId: STREAM }, caller, REQ),
      );

      expect('enrollmentKey' in view).toBe(false);
      expect(view.requiresEnrollmentKey).toBe(true);
      expect(JSON.stringify(view)).not.toContain('секрет');
    },
  );
});

describe('GetStreamUc — startDay: день старта по зоне школы', () => {
  const uc = () => new GetStreamUc(env.deps, StreamModuleDef);
  const dayOf = async (startDate: number) => {
    env.streams.seed(state('enrollment', { startDate }));
    return expectOk(await uc().handle({ streamId: STREAM }, student, REQ))
      .startDay;
  };

  it('начало дня школы → этот день', async () => {
    expect(await dayOf(Date.UTC(2026, 4, 31, 19))).toBe('2026-06-01');
  });

  it('старый поток со временем (12:00 UTC) → его день', async () => {
    expect(await dayOf(Date.UTC(2026, 5, 1, 12))).toBe('2026-06-01');
  });

  it('границы суток зоны школы: 18:59:59 UTC — прежний день, 19:00 UTC — следующий', async () => {
    expect(await dayOf(Date.UTC(2026, 5, 1, 18, 59, 59))).toBe('2026-06-01');
    expect(await dayOf(Date.UTC(2026, 5, 1, 19))).toBe('2026-06-02');
  });

  it('startTime — время старта по зоне школы с подписью зоны: 14:00 UTC → «19:00 (UTC+5)»', async () => {
    env.streams.seed(
      state('enrollment', { startDate: Date.UTC(2026, 5, 1, 14) }),
    );

    const view = expectOk(
      await uc().handle({ streamId: STREAM }, student, REQ),
    );

    expect(view.startDay).toBe('2026-06-01');
    expect(view.startTime).toBe('19:00 (UTC+5)');
  });

  it('startDate в ответе остаётся моментом', async () => {
    env.streams.seed(
      state('enrollment', { startDate: Date.UTC(2026, 4, 31, 19) }),
    );

    const view = expectOk(
      await uc().handle({ streamId: STREAM }, student, REQ),
    );

    expect(view.startDate).toBe(Date.UTC(2026, 4, 31, 19));
  });
});

// Тема потока в карточке: `topicRemovalDay` — день удаления темы по
// зоне школы нужен уведомлениям о завершении; их читает и система (D-UI-143).
describe('GetStreamUc — день удаления темы', () => {
  const uc = () => new GetStreamUc(env.deps, StreamModuleDef);
  const input = { streamId: STREAM };
  /** Начало 2026-06-08 по школе (Asia/Oral, UTC+5): 19:00 UTC накануне. */
  const REMOVE_AT = Date.UTC(2026, 5, 7, 19);

  it('тема жива, срок записан — день школы, а не UTC; читает и система', async () => {
    env.streams.seed(
      state('completed', {
        completedAt: T0,
        topic: { handle: '-1001234567890:42', removeAt: REMOVE_AT },
      }),
    );

    expect(
      expectOk(await uc().handle(input, mentor, REQ)).topicRemovalDay,
    ).toBe('2026-06-08');
    expect(
      expectOk(await uc().handle(input, system, REQ)).topicRemovalDay,
    ).toBe('2026-06-08');
  });

  it('темы нет (или её удалили) — поля нет вовсе', async () => {
    env.streams.seed(state('active', { topicRemovedAt: T0 }));

    const view = expectOk(await uc().handle(input, mentor, REQ));

    expect('topicRemovalDay' in view).toBe(false);
  });
});

describe('ListStreamsUc', () => {
  const uc = () => new ListStreamsUc(env.deps, StreamModuleDef);

  type FilterCase = [
    title: string,
    input: ParsedInputOf<typeof ListStreamsUcDef>,
    caller: Caller<StreamUser>,
    seeded: StreamState[],
    filter: object,
    statuses: StreamState['status'][],
  ];

  const filterCases: FilterCase[] = [
    [
      'фильтр status, mentorId, schoolId уходит в репозиторий как есть',
      { status: 'active', mentorId: MENTOR_ID, schoolId: SCHOOL },
      student,
      [state('active')],
      { status: 'active', mentorId: MENTOR_ID, schoolId: SCHOOL },
      ['active'],
    ],
    [
      'только schoolId — фильтр { schoolId }',
      { schoolId: SCHOOL },
      student,
      [state('enrollment')],
      { schoolId: SCHOOL },
      ['enrollment'],
    ],
    [
      'без фильтра — все потоки',
      {},
      anonymous,
      [state('enrollment'), state('archived', { uuid: U1 })],
      {},
      ['enrollment', 'archived'],
    ],
  ];

  it.each(filterCases)(
    '%s',
    async (_, input, caller, seeded, filter, statuses) => {
      env.answerWith(...seeded);

      const list = expectOk(await uc().handle(input, caller, REQ));

      expect(env.asked.filter).toEqual(filter);
      expect(list.map((s) => s.status)).toEqual(statuses);
      expect(list[0]?.schoolId).toBe(SCHOOL);
    },
  );
});

describe('GetStreamMembersUc', () => {
  const uc = () => new GetStreamMembersUc(env.deps, StreamModuleDef);

  it('нет потока — Ok(undefined), не ошибка', async () => {
    expect(
      expectOk(await uc().handle({ streamId: STREAM }, system, REQ)),
    ).toBeUndefined();
  });
});

describe('GetStreamPresenceUc', () => {
  const uc = () => new GetStreamPresenceUc(env.deps, StreamModuleDef);

  it('поток есть — exists: true', async () => {
    env.streams.seed(state('active'));

    expect(
      expectOk(await uc().handle({ streamId: STREAM }, system, REQ)),
    ).toEqual({
      exists: true,
    });
  });

  it('потока нет — exists: false без ошибки', async () => {
    expect(
      expectOk(await uc().handle({ streamId: STREAM }, system, REQ)),
    ).toEqual({
      exists: false,
    });
  });
});
