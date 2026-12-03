import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import {
  GroupParticipantAr,
  GroupParticipantArDef,
} from './group-participant.ar';
import { GroupParticipantEvents } from './group-participant.events';
import {
  approvedBy,
  DECLINED,
  EXCLUDED,
  LISTED,
  PARTICIPANT,
  PENDING,
  stored,
  T0,
  T1,
  USER,
} from './group-participant.fixture';
import type { GroupParticipantState } from './group-participant.state';

// Участник группы студентов (В1, П-1, П-8): запись на человека, в ней заявка
// на вход (`request`) и вход в обход (`outsider`). Решение «есть ли основание»
// принимает DCS и передаёт агрегату флагом `hasBasis` — самих оснований
// агрегат не знает. Переходы заявки: pending → approved (сама по основанию
// или организатором) / declined; повторная заявка перезаписывает `request`.
// Мутации, меняющие состояние, отвечают `changed`, иначе `unchanged` (версия и
// `updatedAt` не растут). Часы — параметр `at` (DOM-14). Состав
// оснований — `group-bases.dqs.test.ts`, решение по ним — `group-admission.dcs.test.ts`.

const restore = (extra: Partial<GroupParticipantState> = {}) =>
  GroupParticipantAr.restore(stored(extra));

const requested = () =>
  GroupParticipantEvents.joinRequested.make({
    participantId: PARTICIPANT,
    userId: USER,
  });
const approved = (by: 'basis' | 'organizer') =>
  GroupParticipantEvents.joinApproved.make({ participantId: PARTICIPANT, by });
const declined = () =>
  GroupParticipantEvents.joinDeclined.make({ participantId: PARTICIPANT });
const outsiderJoined = () =>
  GroupParticipantEvents.outsiderJoined.make({
    participantId: PARTICIPANT,
    userId: USER,
  });
const outsiderExcluded = () =>
  GroupParticipantEvents.outsiderExcluded.make({ participantId: PARTICIPANT });

describe('GroupParticipantAr.create', () => {
  it('пустой участник: заявки и входа нет, createdAt = updatedAt = at, version 0, событий нет', () => {
    const ar = expectOk(
      GroupParticipantAr.create({ uuid: PARTICIPANT, userId: USER }, T0),
    );

    expect(ar.snapshot()).toStrictEqual({
      uuid: PARTICIPANT,
      userId: USER,
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
    expect(ar.pullEvents()).toEqual([]);
    expect(
      v.safeParse(GroupParticipantArDef.state, ar.snapshot()).success,
    ).toBe(true);
  });
});

describe('GroupParticipantAr.requestJoin', () => {
  it('основания нет: заявка pending с requestedAt = at, событие joinRequested, version растёт', () => {
    const ar = restore();

    expect(expectOk(ar.requestJoin(false, T1))).toBe('changed');

    expect(ar.snapshot()).toStrictEqual({
      ...stored(),
      request: { status: 'pending', requestedAt: T1 },
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([requested()]);
  });

  it('основание есть: заявка сразу approved/basis, решена в at; событие joinApproved(basis)', () => {
    const ar = restore();

    expect(expectOk(ar.requestJoin(true, T1))).toBe('changed');

    expect(ar.snapshot().request).toStrictEqual({
      status: 'approved',
      by: 'basis',
      requestedAt: T1,
      decidedAt: T1,
    });
    expect(ar.pullEvents()).toEqual([approved('basis')]);
  });

  it('заявка уже ждёт решения, основания нет: ничего не меняется — requestedAt прежний, версия та же, событий нет', () => {
    const ar = restore({ request: PENDING });

    expect(expectOk(ar.requestJoin(false, T1))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(stored({ request: PENDING }));
    expect(ar.pullEvents()).toEqual([]);
  });

  it('заявка ждёт решения, а основание появилось: одобряется сама, событие joinApproved(basis)', () => {
    const ar = restore({ request: PENDING });

    expect(expectOk(ar.requestJoin(true, T1))).toBe('changed');

    expect(ar.snapshot().request).toStrictEqual({
      status: 'approved',
      by: 'basis',
      requestedAt: T1,
      decidedAt: T1,
    });
    expect(ar.pullEvents()).toEqual([approved('basis')]);
  });

  it('после отклонения новая заявка перезаписывает прежнюю: pending, requestedAt = at, решения и by нет', () => {
    const ar = restore({ request: DECLINED });

    expect(expectOk(ar.requestJoin(false, T1))).toBe('changed');

    expect(ar.snapshot().request).toStrictEqual({
      status: 'pending',
      requestedAt: T1,
    });
    expect(ar.pullEvents()).toEqual([requested()]);
  });

  it('после одобрения по основанию, которого уже нет: заново pending и joinRequested', () => {
    const ar = restore({ request: approvedBy('basis') });

    expectOk(ar.requestJoin(false, T1));

    expect(ar.snapshot().request).toStrictEqual({
      status: 'pending',
      requestedAt: T1,
    });
    expect(ar.pullEvents()).toEqual([requested()]);
  });

  it('вышел и подал заявку снова при основании: одобряется заново — событие нужно, чтобы пустить в группу', () => {
    const ar = restore({ request: approvedBy('basis') });

    expect(expectOk(ar.requestJoin(true, T1))).toBe('changed');

    expect(ar.snapshot().request).toMatchObject({
      status: 'approved',
      requestedAt: T1,
      decidedAt: T1,
    });
    expect(ar.pullEvents()).toEqual([approved('basis')]);
  });

  it('принятый организатором подал заявку снова: основание держится на решении организатора, поэтому `by` остаётся organizer', () => {
    const ar = restore({ request: approvedBy('organizer') });

    expect(expectOk(ar.requestJoin(true, T1))).toBe('changed');

    expect(ar.snapshot().request).toStrictEqual({
      status: 'approved',
      by: 'organizer',
      requestedAt: T1,
      decidedAt: T1,
    });
    expect(ar.isAdmittedByOrganizer()).toBe(true);
    expect(ar.pullEvents()).toEqual([approved('organizer')]);
  });

  it('вход в обход заявка не трогает', () => {
    const ar = restore({ outsider: LISTED });

    expectOk(ar.requestJoin(false, T1));

    expect(ar.snapshot().outsider).toStrictEqual(LISTED);
  });
});

describe('GroupParticipantAr.noteJoined', () => {
  it('основания нет: вход в обход с since = at, событие outsiderJoined, version растёт', () => {
    const ar = restore();

    expect(expectOk(ar.noteJoined(false, T1))).toBe('changed');

    expect(ar.snapshot()).toStrictEqual({
      ...stored(),
      outsider: { since: T1 },
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([outsiderJoined()]);
  });

  it('уже в списке и не исключён: ничего не меняется, события нет (повтор сигнала)', () => {
    const ar = restore({ outsider: LISTED });

    expect(expectOk(ar.noteJoined(false, T1))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(stored({ outsider: LISTED }));
    expect(ar.pullEvents()).toEqual([]);
  });

  it('исключён и вошёл снова: новый вход с since = at, excludedAt снят, событие повторяется', () => {
    const ar = restore({ outsider: EXCLUDED });

    expect(expectOk(ar.noteJoined(false, T1))).toBe('changed');

    expect(ar.snapshot().outsider).toStrictEqual({ since: T1 });
    expect(ar.pullEvents()).toEqual([outsiderJoined()]);
  });

  it('основание есть, входа не было: ничего не меняется и события нет', () => {
    const ar = restore();

    expect(expectOk(ar.noteJoined(true, T1))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(stored());
    expect(ar.pullEvents()).toEqual([]);
  });

  it.each([
    ['в списке', LISTED],
    ['исключён', EXCLUDED],
  ] as const)(
    'основание появилось у вошедшего в обход (%s): вход снимается, события нет',
    (_, outsider) => {
      const ar = restore({ outsider });

      expect(expectOk(ar.noteJoined(true, T1))).toBe('changed');

      expect('outsider' in ar.snapshot()).toBe(false);
      expect(ar.snapshot()).toMatchObject({ updatedAt: T1, version: 1 });
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('заявка при входе не меняется — ни отклонённая, ни ждущая', () => {
    const declinedAr = restore({ request: DECLINED });
    const pendingAr = restore({ request: PENDING });

    expectOk(declinedAr.noteJoined(false, T1));
    expectOk(pendingAr.noteJoined(false, T1));

    expect(declinedAr.snapshot().request).toStrictEqual(DECLINED);
    expect(pendingAr.snapshot().request).toStrictEqual(PENDING);
  });
});

describe('GroupParticipantAr.approve', () => {
  it('ждущая заявка → approved/organizer, decidedAt = at, requestedAt прежний; событие joinApproved(organizer)', () => {
    const ar = restore({ request: PENDING });

    expectOk(ar.approve(T1));

    expect(ar.snapshot()).toStrictEqual({
      ...stored(),
      request: {
        status: 'approved',
        by: 'organizer',
        requestedAt: T0,
        decidedAt: T1,
      },
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([approved('organizer')]);
  });

  it.each([
    ['заявки не было', undefined],
    ['заявка уже одобрена', approvedBy('organizer')],
    ['заявка одобрена по основанию', approvedBy('basis')],
    ['заявка отклонена', DECLINED],
  ] as const)(
    '%s — GROUP_PARTICIPANT_REQUEST_NOT_PENDING, состояние и события не меняются',
    (_, request) => {
      const before = stored(request === undefined ? {} : { request });
      const ar = GroupParticipantAr.restore(before);

      const error = expectErr(
        ar.approve(T1),
        'GROUP_PARTICIPANT_REQUEST_NOT_PENDING',
      );

      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toStrictEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('GroupParticipantAr.decline', () => {
  it('ждущая заявка → declined, decidedAt = at, requestedAt прежний, by нет; событие joinDeclined', () => {
    const ar = restore({ request: PENDING });

    expectOk(ar.decline(T1));

    expect(ar.snapshot()).toStrictEqual({
      ...stored(),
      request: { status: 'declined', requestedAt: T0, decidedAt: T1 },
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([declined()]);
  });

  it.each([
    ['заявки не было', undefined],
    ['заявка уже одобрена', approvedBy('organizer')],
    ['заявка уже отклонена', DECLINED],
  ] as const)(
    '%s — GROUP_PARTICIPANT_REQUEST_NOT_PENDING, состояние и события не меняются',
    (_, request) => {
      const before = stored(request === undefined ? {} : { request });
      const ar = GroupParticipantAr.restore(before);

      const error = expectErr(
        ar.decline(T1),
        'GROUP_PARTICIPANT_REQUEST_NOT_PENDING',
      );

      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toStrictEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('GroupParticipantAr.exclude', () => {
  it('вошедший в обход без основания: excludedAt = at, since прежний; событие outsiderExcluded', () => {
    const ar = restore({ outsider: LISTED });

    expectOk(ar.exclude(false, T1));

    expect(ar.snapshot()).toStrictEqual({
      ...stored(),
      outsider: { since: T0, excludedAt: T1 },
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([outsiderExcluded()]);
  });

  it.each([
    ['входа в обход не было', undefined],
    ['уже исключён', EXCLUDED],
  ] as const)(
    '%s — GROUP_PARTICIPANT_NOT_OUTSIDER, состояние и события не меняются',
    (_, outsider) => {
      const before = stored(outsider === undefined ? {} : { outsider });
      const ar = GroupParticipantAr.restore(before);

      const error = expectErr(
        ar.exclude(false, T1),
        'GROUP_PARTICIPANT_NOT_OUTSIDER',
      );

      expect(error.kind).toBe('conflict');
      expect(ar.snapshot()).toStrictEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('у вошедшего появилось основание — GROUP_PARTICIPANT_HAS_BASIS, состояние и события не меняются', () => {
    const before = stored({ outsider: LISTED });
    const ar = GroupParticipantAr.restore(before);

    const error = expectErr(
      ar.exclude(true, T1),
      'GROUP_PARTICIPANT_HAS_BASIS',
    );

    expect(error.kind).toBe('conflict');
    expect(ar.snapshot()).toStrictEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('входа нет и основание есть — сначала NOT_OUTSIDER: исключать некого', () => {
    const ar = restore();

    expectErr(ar.exclude(true, T1), 'GROUP_PARTICIPANT_NOT_OUTSIDER');
  });
});

describe('GroupParticipantAr.noteLeft', () => {
  it.each([
    ['в списке', LISTED],
    ['исключён', EXCLUDED],
  ] as const)(
    'вышел из группы (%s): вход в обход убран, события нет',
    (_, outsider) => {
      const ar = restore({ outsider });

      expect(expectOk(ar.noteLeft(T1))).toBe('changed');

      expect('outsider' in ar.snapshot()).toBe(false);
      expect(ar.snapshot()).toMatchObject({ updatedAt: T1, version: 1 });
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('входа не было: ничего не меняется (повтор сигнала)', () => {
    const ar = restore({ request: PENDING });

    expect(expectOk(ar.noteLeft(T1))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(stored({ request: PENDING }));
  });

  it('заявку выход не трогает', () => {
    const ar = restore({ request: PENDING, outsider: LISTED });

    expectOk(ar.noteLeft(T1));

    expect(ar.snapshot().request).toStrictEqual(PENDING);
  });
});

describe('вопросы', () => {
  it.each([
    ['заявки нет', undefined, false],
    ['ждёт решения', PENDING, false],
    ['одобрена по основанию', approvedBy('basis'), false],
    ['одобрена организатором', approvedBy('organizer'), true],
    ['отклонена', DECLINED, false],
  ] as const)('isAdmittedByOrganizer: заявка %s', (_, request, expected) => {
    const ar = restore(request === undefined ? {} : { request });

    expect(ar.isAdmittedByOrganizer()).toBe(expected);
  });

  it.each([
    ['входа нет', undefined, false],
    ['в списке', LISTED, true],
    ['исключён', EXCLUDED, false],
  ] as const)('isOutsider: %s', (_, outsider, expected) => {
    const ar = restore(outsider === undefined ? {} : { outsider });

    expect(ar.isOutsider()).toBe(expected);
  });
});
