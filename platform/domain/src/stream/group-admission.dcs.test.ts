import { describe, expect, it } from 'bun:test';
import type { SchoolRole } from '@u7-scl/domain/user/contract';
import { expectOk } from 'dmg-core/testing';
import { GroupAdmissionDcs } from './group-admission.dcs';
import { GroupParticipantAr } from './group-participant/group-participant.ar';
import { GroupParticipantEvents } from './group-participant/group-participant.events';
import {
  approvedBy,
  DECLINED,
  EXCLUDED,
  LISTED,
  PARTICIPANT,
  PENDING,
  stored,
  T1,
  USER,
} from './group-participant/group-participant.fixture';
import type { GroupParticipantState } from './group-participant/group-participant.state';
import { StudentAr } from './student/student.ar';
import { STREAM, stored as studentStored } from './student/student.fixture';
import type { StudentState } from './student/student.state';

// Решение «основание есть или нет» для заявки и вступления в группу студентов
// (В2, В4 с П-8): основания считает `GroupBasesDqs` (ветки — в его тесте), DCS
// отдаёт агрегату участника только флаг и решает, какой метод вызвать. Принятый
// организатором — основание, DCS берёт его из самого участника. Что меняется и
// какие события — видно на участнике; результат DCS — `changed` / `unchanged`
// (по нему вызывающий решает, писать ли участника).

const requested = GroupParticipantEvents.joinRequested.make({
  participantId: PARTICIPANT,
  userId: USER,
});
const approvedByBasis = GroupParticipantEvents.joinApproved.make({
  participantId: PARTICIPANT,
  by: 'basis',
});
const outsiderJoined = GroupParticipantEvents.outsiderJoined.make({
  participantId: PARTICIPANT,
  userId: USER,
});

const participantOf = (extra: Partial<GroupParticipantState> = {}) =>
  GroupParticipantAr.restore(stored(extra));

const recordOf = (status: StudentState['status'], extra = {}) =>
  StudentAr.restore(studentStored(status, extra));

const facts = (
  schoolRoles: readonly SchoolRole[] = [],
  removedTopicStreamIds: readonly string[] = [],
) => ({ schoolRoles, removedTopicStreamIds: new Set(removedTopicStreamIds) });

const dcsOf = (
  participant: GroupParticipantAr,
  records: readonly StudentAr[] = [],
  schoolFacts = facts(),
) => new GroupAdmissionDcs(participant, records, schoolFacts);

describe('GroupAdmissionDcs.requestJoin — заявка на вход', () => {
  it.each([
    ['запись студента', [recordOf('active')], facts()],
    ['роль школы', [], facts(['MENTOR'])],
  ] as const)(
    'основание есть (%s): заявка одобрена сама, событие joinApproved(basis)',
    (_, records, schoolFacts) => {
      const participant = participantOf();

      const result = dcsOf(participant, records, schoolFacts).requestJoin(T1);

      expect(expectOk(result)).toBe('changed');
      expect(participant.snapshot().request).toMatchObject({
        status: 'approved',
        by: 'basis',
      });
      expect(participant.pullEvents()).toEqual([approvedByBasis]);
    },
  );

  it.each([
    ['записей и ролей нет', [], facts()],
    [
      'выпускник, чью тему удалил бот',
      [
        recordOf('advanced', {
          completionDetails: { nextPreference: 'undecided' },
        }),
      ],
      facts([], [STREAM]),
    ],
  ] as const)(
    'основания нет (%s): заявка ждёт решения, событие joinRequested',
    (_, records, schoolFacts) => {
      const participant = participantOf();

      const result = dcsOf(participant, records, schoolFacts).requestJoin(T1);

      expect(expectOk(result)).toBe('changed');
      expect(participant.snapshot().request).toStrictEqual({
        status: 'pending',
        requestedAt: T1,
      });
      expect(participant.pullEvents()).toEqual([requested]);
    },
  );

  it('заявка уже ждёт решения, основания нет: unchanged, событий нет', () => {
    const participant = participantOf({ request: PENDING });

    expect(expectOk(dcsOf(participant).requestJoin(T1))).toBe('unchanged');
    expect(participant.pullEvents()).toEqual([]);
  });

  it('отклонённая заявка основания не даёт: повторная заявка снова ждёт решения', () => {
    const participant = participantOf({ request: DECLINED });

    expectOk(dcsOf(participant).requestJoin(T1));

    expect(participant.snapshot().request).toMatchObject({ status: 'pending' });
    expect(participant.pullEvents()).toEqual([requested]);
  });

  it('принятый организатором — основание: заявка одобряется сама, а решение организатора не теряется (by остаётся organizer)', () => {
    const participant = participantOf({ request: approvedBy('organizer') });

    expect(expectOk(dcsOf(participant).requestJoin(T1))).toBe('changed');

    expect(participant.snapshot().request).toMatchObject({
      status: 'approved',
      by: 'organizer',
      requestedAt: T1,
    });
    expect(participant.pullEvents()).toEqual([
      GroupParticipantEvents.joinApproved.make({
        participantId: PARTICIPANT,
        by: 'organizer',
      }),
    ]);
  });
});

describe('GroupAdmissionDcs.noteJoined — вступление в группу', () => {
  it.each([
    ['запись студента', [recordOf('active')], facts()],
    ['роль школы', [], facts(['ORGANIZER'])],
  ] as const)(
    'основание есть (%s): тишина, участник не меняется',
    (_, records, schoolFacts) => {
      const participant = participantOf();

      const result = dcsOf(participant, records, schoolFacts).noteJoined(T1);

      expect(expectOk(result)).toBe('unchanged');
      expect(participant.snapshot()).toStrictEqual(stored());
      expect(participant.pullEvents()).toEqual([]);
    },
  );

  it.each([
    ['записей и ролей нет', [], facts()],
    [
      'выпускник, чью тему удалил бот',
      [
        recordOf('advanced', {
          completionDetails: { nextPreference: 'undecided' },
        }),
      ],
      facts([], [STREAM]),
    ],
  ] as const)(
    'основания нет (%s): вход в обход и событие outsiderJoined',
    (_, records, schoolFacts) => {
      const participant = participantOf();

      const result = dcsOf(participant, records, schoolFacts).noteJoined(T1);

      expect(expectOk(result)).toBe('changed');
      expect(participant.snapshot().outsider).toStrictEqual({ since: T1 });
      expect(participant.pullEvents()).toEqual([outsiderJoined]);
    },
  );

  it('принятый организатором — основание: тишина, входа в обход нет', () => {
    const participant = participantOf({ request: approvedBy('organizer') });

    expect(expectOk(dcsOf(participant).noteJoined(T1))).toBe('unchanged');
    expect(participant.pullEvents()).toEqual([]);
  });

  it('принятый организатором, ранее вошедший в обход: вход снимается, события нет', () => {
    const participant = participantOf({
      request: approvedBy('organizer'),
      outsider: LISTED,
    });

    expect(expectOk(dcsOf(participant).noteJoined(T1))).toBe('changed');

    expect('outsider' in participant.snapshot()).toBe(false);
    expect(participant.pullEvents()).toEqual([]);
  });

  it('одобрение по основанию (basis) само основания не даёт: основания нет — вход в обход', () => {
    const participant = participantOf({ request: approvedBy('basis') });

    expectOk(dcsOf(participant).noteJoined(T1));

    expect(participant.pullEvents()).toEqual([outsiderJoined]);
  });

  it('отклонённая заявка основания не даёт: вошёл иначе — вход в обход', () => {
    const participant = participantOf({ request: DECLINED });

    expectOk(dcsOf(participant).noteJoined(T1));

    expect(participant.pullEvents()).toEqual([outsiderJoined]);
  });

  it('уже в списке и не исключён: unchanged, событий нет', () => {
    const participant = participantOf({ outsider: LISTED });

    expect(expectOk(dcsOf(participant).noteJoined(T1))).toBe('unchanged');
    expect(participant.pullEvents()).toEqual([]);
  });

  it('исключён и вошёл снова без основания: событие outsiderJoined повторяется', () => {
    const participant = participantOf({ outsider: EXCLUDED });

    expect(expectOk(dcsOf(participant).noteJoined(T1))).toBe('changed');
    expect(participant.pullEvents()).toEqual([outsiderJoined]);
  });
});
