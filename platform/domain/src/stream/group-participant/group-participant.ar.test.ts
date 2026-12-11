import { describe, expect, it } from 'bun:test';
import { expectErr, expectOk } from 'dmg-core/testing';
import * as v from 'valibot';
import { DAY_MS } from '../student-group.const';
import {
  GroupParticipantAr,
  GroupParticipantArDef,
} from './group-participant.ar';
import { GroupParticipantEvents } from './group-participant.events';
import {
  approvedBy,
  DECLINED,
  EXCLUDED,
  KEPT,
  LISTED,
  PARTICIPANT,
  PENDING,
  stored,
  T0,
  T1,
  USER,
} from './group-participant.fixture';
import type { GroupParticipantState } from './group-participant.state';

// Участник группы студентов: запись на человека, в ней заявка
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
// Одобрение через `requestJoin` — без `userId`: «приняли» ему не уходит.
const approved = (by: 'basis' | 'organizer') =>
  GroupParticipantEvents.joinApproved.make({ participantId: PARTICIPANT, by });
// Решение организатора (`approve`) — с `userId`: ему уйдёт «приняли».
const approvedByDecision = () =>
  GroupParticipantEvents.joinApproved.make({
    participantId: PARTICIPANT,
    by: 'organizer',
    userId: USER,
  });
const declined = (note?: string) =>
  GroupParticipantEvents.joinDeclined.make({
    participantId: PARTICIPANT,
    userId: USER,
    ...(note === undefined ? {} : { note }),
  });
const outsiderJoined = () =>
  GroupParticipantEvents.outsiderJoined.make({
    participantId: PARTICIPANT,
    userId: USER,
  });
const outsiderExcluded = (note?: string) =>
  GroupParticipantEvents.outsiderExcluded.make({
    participantId: PARTICIPANT,
    userId: USER,
    ...(note === undefined ? {} : { note }),
  });
const outsiderLeft = () =>
  GroupParticipantEvents.outsiderLeft.make({
    participantId: PARTICIPANT,
    userId: USER,
  });
const lingered = () =>
  GroupParticipantEvents.joinRequestLingered.make({
    participantId: PARTICIPANT,
    userId: USER,
  });
const outsiderKept = () =>
  GroupParticipantEvents.outsiderKept.make({ participantId: PARTICIPANT });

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
  it('основания нет: заявка pending с requestedAt = at, событие joinRequested, version растёт, вход в обход не тронут', () => {
    const ar = restore({ outsider: LISTED });

    expect(expectOk(ar.requestJoin(false, T1))).toBe('changed');

    expect(ar.snapshot()).toStrictEqual({
      ...stored({ outsider: LISTED }),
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
    const [event] = ar.pullEvents();
    expect(event).toEqual(approved('basis'));
    // «приняли» одобренному по основанию не уходит: userId в событии нет.
    expect(event?.payload).toStrictEqual({
      participantId: PARTICIPANT,
      by: 'basis',
    });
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

  it('отклонённая со словом заявка и новая подача: pending, слова организатора нет', () => {
    const ar = restore({ request: { ...DECLINED, note: 'Набор в январе' } });

    expect(expectOk(ar.requestJoin(false, T1))).toBe('changed');

    expect(ar.snapshot().request).toStrictEqual({
      status: 'pending',
      requestedAt: T1,
    });
    expect(ar.snapshot().request).not.toHaveProperty('note');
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

  it('после одобрения по основанию, которого уже нет: заново pending и joinRequested', () => {
    const ar = restore({ request: approvedBy('basis') });

    expect(expectOk(ar.requestJoin(false, T1))).toBe('changed');

    expect(ar.snapshot().request).toStrictEqual({
      status: 'pending',
      requestedAt: T1,
    });
    expect(ar.pullEvents()).toEqual([requested()]);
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
    expect(ar.pullEvents()).toEqual([approved('organizer')]);
  });

  it('оставленный без основания подал заявку (сигнал выхода пропущен): `by` basis — решение «оставить» не переживает выход, К-7', () => {
    const ar = restore({ outsider: KEPT });

    expect(expectOk(ar.requestJoin(true, T1))).toBe('changed');

    expect(ar.snapshot().request).toStrictEqual({
      status: 'approved',
      by: 'basis',
      requestedAt: T1,
      decidedAt: T1,
    });
    expect(ar.pullEvents()).toEqual([approved('basis')]);
  });
});

describe('GroupParticipantAr.noteJoined', () => {
  it('основания нет: вход в обход с since = at, событие outsiderJoined, version растёт, заявка не тронута', () => {
    const ar = restore({ request: PENDING });

    expect(expectOk(ar.noteJoined(false, T1))).toBe('changed');

    expect(ar.snapshot()).toStrictEqual({
      ...stored({ request: PENDING }),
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

  it('исключённый со словом вошёл снова: слова организатора в новом входе нет', () => {
    const ar = restore({
      outsider: { since: T0, excludedAt: T0, note: 'Поток закончился в мае' },
    });

    expectOk(ar.noteJoined(false, T1));

    expect(ar.snapshot().outsider).toStrictEqual({ since: T1 });
  });

  it('основание есть, входа не было: ничего не меняется и события нет', () => {
    const ar = restore();

    expect(expectOk(ar.noteJoined(true, T1))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(stored());
    expect(ar.pullEvents()).toEqual([]);
  });

  it.each([
    ['основания нет', false],
    ['основание есть', true],
  ] as const)(
    'оставлен, %s: unchanged — решение организатора не стирается повтором сигнала, событий нет',
    (_, hasBasis) => {
      const ar = restore({ outsider: KEPT });

      expect(expectOk(ar.noteJoined(hasBasis, T1))).toBe('unchanged');

      expect(ar.snapshot()).toStrictEqual(stored({ outsider: KEPT }));
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('основание появилось у исключённого: вход снимается, события нет, заявка не тронута', () => {
    const ar = restore({ outsider: EXCLUDED, request: DECLINED });

    expect(expectOk(ar.noteJoined(true, T1))).toBe('changed');

    expect(ar.snapshot()).toStrictEqual({
      ...stored({ request: DECLINED }),
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([]);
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
    expect(ar.pullEvents()).toEqual([approvedByDecision()]);
  });

  it.each([
    ['заявки не было', undefined],
    ['заявка уже одобрена', approvedBy('organizer')],
    ['заявка отклонена', DECLINED],
  ] as const)(
    '%s — GROUP_PARTICIPANT_REQUEST_NOT_PENDING, состояние и события не меняются',
    (_, request) => {
      const before = stored(request === undefined ? {} : { request });
      const ar = GroupParticipantAr.restore(before);

      expectErr(ar.approve(T1), 'GROUP_PARTICIPANT_REQUEST_NOT_PENDING');

      expect(ar.snapshot()).toStrictEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('GroupParticipantAr.decline', () => {
  it('ждущая заявка → declined, decidedAt = at, requestedAt прежний, by нет; событие joinDeclined', () => {
    const ar = restore({ request: PENDING });

    expectOk(ar.decline(undefined, T1));

    expect(ar.snapshot()).toStrictEqual({
      ...stored(),
      request: { status: 'declined', requestedAt: T0, decidedAt: T1 },
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([declined()]);
  });

  it('со словом организатора: слово — в заявке и в событии, вместе с userId', () => {
    const ar = restore({ request: PENDING });

    expectOk(ar.decline('Набор в январе', T1));

    expect(ar.snapshot().request).toStrictEqual({
      status: 'declined',
      requestedAt: T0,
      decidedAt: T1,
      note: 'Набор в январе',
    });
    expect(ar.pullEvents()).toEqual([declined('Набор в январе')]);
  });

  it('без слова: поля note нет ни в заявке, ни в событии, userId в событии есть', () => {
    const ar = restore({ request: PENDING });

    expectOk(ar.decline(undefined, T1));

    expect(ar.snapshot().request).not.toHaveProperty('note');
    const [event] = ar.pullEvents();
    expect(event?.payload).toStrictEqual({
      participantId: PARTICIPANT,
      userId: USER,
    });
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

      expectErr(
        ar.decline(undefined, T1),
        'GROUP_PARTICIPANT_REQUEST_NOT_PENDING',
      );

      expect(ar.snapshot()).toStrictEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('GroupParticipantAr.exclude', () => {
  it('без слова: excludedAt = at, since прежний, note нет; событие outsiderExcluded { participantId, userId }', () => {
    const ar = restore({ outsider: LISTED });

    expectOk(ar.exclude(false, undefined, T1));

    expect(ar.snapshot()).toStrictEqual({
      ...stored(),
      outsider: { since: T0, excludedAt: T1 },
      updatedAt: T1,
      version: 1,
    });
    const [event] = ar.pullEvents();
    expect(event?.payload).toStrictEqual({
      participantId: PARTICIPANT,
      userId: USER,
    });
  });

  it('со словом организатора: слово — в записи и в событии, вместе с userId', () => {
    const ar = restore({ outsider: LISTED });

    expectOk(ar.exclude(false, 'Поток закончился в мае', T1));

    expect(ar.snapshot().outsider).toStrictEqual({
      since: T0,
      excludedAt: T1,
      note: 'Поток закончился в мае',
    });
    expect(ar.pullEvents()).toEqual([
      outsiderExcluded('Поток закончился в мае'),
    ]);
  });

  it.each([
    ['входа в обход не было', undefined],
    ['уже исключён', EXCLUDED],
    ['оставлен организатором', KEPT],
  ] as const)(
    '%s — GROUP_PARTICIPANT_NOT_OUTSIDER, состояние и события не меняются',
    (_, outsider) => {
      const before = stored(outsider === undefined ? {} : { outsider });
      const ar = GroupParticipantAr.restore(before);

      expectErr(
        ar.exclude(false, undefined, T1),
        'GROUP_PARTICIPANT_NOT_OUTSIDER',
      );

      expect(ar.snapshot()).toStrictEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );

  it('у вошедшего появилось основание — GROUP_PARTICIPANT_HAS_BASIS, состояние и события не меняются', () => {
    const before = stored({ outsider: LISTED });
    const ar = GroupParticipantAr.restore(before);

    expectErr(ar.exclude(true, undefined, T1), 'GROUP_PARTICIPANT_HAS_BASIS');

    expect(ar.snapshot()).toStrictEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('входа нет и основание есть — сначала NOT_OUTSIDER: исключать некого', () => {
    const ar = restore();

    expectErr(
      ar.exclude(true, undefined, T1),
      'GROUP_PARTICIPANT_NOT_OUTSIDER',
    );
  });
});

describe('GroupParticipantAr.keep', () => {
  it('вошедший в обход без основания: keptAt = at, since прежний; событие outsiderKept, версия растёт', () => {
    const ar = restore({ outsider: LISTED });

    expectOk(ar.keep(false, T1));

    expect(ar.snapshot()).toStrictEqual({
      ...stored(),
      outsider: { since: T0, keptAt: T1 },
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([outsiderKept()]);
  });

  it.each([
    [
      'входа в обход не было',
      undefined,
      false,
      'GROUP_PARTICIPANT_NOT_OUTSIDER',
    ],
    ['уже исключён', EXCLUDED, false, 'GROUP_PARTICIPANT_NOT_OUTSIDER'],
    ['уже оставлен', KEPT, false, 'GROUP_PARTICIPANT_NOT_OUTSIDER'],
    [
      'в списке, основание появилось',
      LISTED,
      true,
      'GROUP_PARTICIPANT_HAS_BASIS',
    ],
    [
      'входа нет и основание есть — сначала NOT_OUTSIDER',
      undefined,
      true,
      'GROUP_PARTICIPANT_NOT_OUTSIDER',
    ],
  ] as const)(
    '%s: отказ, состояние и события не меняются',
    (_, outsider, hasBasis, code) => {
      const before = stored(outsider === undefined ? {} : { outsider });
      const ar = GroupParticipantAr.restore(before);

      expectErr(ar.keep(hasBasis, T1), code);

      expect(ar.snapshot()).toStrictEqual(before);
      expect(ar.pullEvents()).toEqual([]);
    },
  );
});

describe('GroupParticipantAr: вопросы об оставленном', () => {
  it.each([
    ['оставлен', { outsider: KEPT }, false, true, true],
    ['в списке', { outsider: LISTED }, true, false, false],
    [
      'заявка одобрена организатором',
      { request: approvedBy('organizer') },
      false,
      false,
      true,
    ],
    [
      'заявка одобрена по основанию',
      { request: approvedBy('basis') },
      false,
      false,
      false,
    ],
  ] as const)(
    '%s: isOutsider, isKept, isAdmittedByOrganizer',
    (_, extra, outsider, kept, admitted) => {
      const ar = restore(extra);

      expect(ar.isOutsider()).toBe(outsider);
      expect(ar.isKept()).toBe(kept);
      expect(ar.isAdmittedByOrganizer()).toBe(admitted);
    },
  );
});

describe('GroupParticipantAr: оставленный вышел и вошёл снова', () => {
  it('noteLeft убирает вход вместе с keptAt; новый вход без основания — снова в списке и outsiderJoined', () => {
    const ar = restore({ outsider: KEPT });

    expect(expectOk(ar.noteLeft(T1))).toBe('changed');
    expect(ar.snapshot().outsider).toBeUndefined();
    expect(expectOk(ar.noteJoined(false, T1))).toBe('changed');

    expect(ar.snapshot().outsider).toStrictEqual({ since: T1 });
    expect(ar.isOutsider()).toBe(true);
    expect(ar.pullEvents()).toEqual([outsiderJoined()]);
  });
});

describe('GroupParticipantAr.noteLeft', () => {
  it('вышел из группы (исключён): вход в обход убран, события нет, заявка не тронута', () => {
    const ar = restore({ request: PENDING, outsider: EXCLUDED });

    expect(expectOk(ar.noteLeft(T1))).toBe('changed');

    expect(ar.snapshot()).toStrictEqual({
      ...stored({ request: PENDING }),
      updatedAt: T1,
      version: 1,
    });
    expect(ar.pullEvents()).toEqual([]);
  });

  it('вышел тот, о ком не решали: вход убран, событие outsiderLeft', () => {
    const ar = restore({ outsider: LISTED });

    expect(expectOk(ar.noteLeft(T1))).toBe('changed');

    expect(ar.snapshot().outsider).toBeUndefined();
    expect(ar.pullEvents()).toEqual([outsiderLeft()]);
  });

  it('входа не было: ничего не меняется (повтор сигнала)', () => {
    const ar = restore({ request: PENDING });

    expect(expectOk(ar.noteLeft(T1))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(stored({ request: PENDING }));
  });
});

// Порог «ещё ждёт» — 3 дня от подачи (`JOIN_REQUEST_LINGER_MS`): тесты берут
// его литералом, а не константой — граница заявлена контрактом.
const THREE_DAYS = 3 * DAY_MS;

describe('GroupParticipantAr.noticeLinger', () => {
  it('ждущая заявка ровно 3 дня: пометка lingerNoticedAt = at, событие joinRequestLingered { participantId, userId }', () => {
    const ar = restore({ request: PENDING });

    expect(expectOk(ar.noticeLinger(T0 + THREE_DAYS))).toBe('changed');

    expect(ar.snapshot()).toStrictEqual({
      ...stored(),
      request: { ...PENDING, lingerNoticedAt: T0 + THREE_DAYS },
      updatedAt: T0 + THREE_DAYS,
      version: 1,
    });
    const [event] = ar.pullEvents();
    expect(event).toEqual(lingered());
    expect(event?.payload).toStrictEqual({
      participantId: PARTICIPANT,
      userId: USER,
    });
  });

  it('ждёт на 1 мс меньше порога: ничего не меняется, версия та же', () => {
    const before = stored({ request: PENDING });
    const ar = GroupParticipantAr.restore(before);

    expect(expectOk(ar.noticeLinger(T0 + THREE_DAYS - 1))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('пометка уже есть: второй вызов — unchanged, событий нет', () => {
    const ar = restore({ request: PENDING });
    expectOk(ar.noticeLinger(T0 + THREE_DAYS));
    ar.pullEvents();

    expect(expectOk(ar.noticeLinger(T0 + 2 * THREE_DAYS))).toBe('unchanged');

    expect(ar.snapshot().version).toBe(1);
    expect(ar.snapshot().request?.lingerNoticedAt).toBe(T0 + THREE_DAYS);
    expect(ar.pullEvents()).toEqual([]);
  });

  it.each([
    ['заявки не было', undefined],
    ['заявка одобрена', approvedBy('organizer')],
    ['заявка отклонена', DECLINED],
  ] as const)('%s — unchanged, события нет', (_, request) => {
    const before = stored(request === undefined ? {} : { request });
    const ar = GroupParticipantAr.restore(before);

    expect(expectOk(ar.noticeLinger(T0 + 10 * THREE_DAYS))).toBe('unchanged');

    expect(ar.snapshot()).toStrictEqual(before);
    expect(ar.pullEvents()).toEqual([]);
  });

  it('сказали о задержке → отклонили → подал снова: новая заявка без пометки и снова получает одно «ещё ждёт»', () => {
    const ar = restore({ request: PENDING });
    expectOk(ar.noticeLinger(T0 + THREE_DAYS));
    expectOk(ar.decline(undefined, T0 + THREE_DAYS + 1));
    const again = T0 + THREE_DAYS + 2;
    expectOk(ar.requestJoin(false, again));
    ar.pullEvents();

    expect(ar.snapshot().request).toStrictEqual({
      status: 'pending',
      requestedAt: again,
    });
    expect(expectOk(ar.noticeLinger(again + THREE_DAYS - 1))).toBe('unchanged');
    expect(expectOk(ar.noticeLinger(again + THREE_DAYS))).toBe('changed');
    expect(ar.pullEvents()).toEqual([lingered()]);
  });
});
