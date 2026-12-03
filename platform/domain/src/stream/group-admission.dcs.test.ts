import { describe, expect, it } from 'bun:test';
import { expectOk } from 'dmg-core/testing';
import { GroupAdmissionDcs } from './group-admission.dcs';
import { GroupParticipantAr } from './group-participant/group-participant.ar';
import { GroupParticipantEvents } from './group-participant/group-participant.events';
import {
  approvedBy,
  DECLINED,
  LISTED,
  PARTICIPANT,
  stored,
  T1,
  USER,
} from './group-participant/group-participant.fixture';
import type { GroupParticipantState } from './group-participant/group-participant.state';
import { StudentAr } from './student/student.ar';
import { stored as studentStored } from './student/student.fixture';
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

const dcsOf = (
  participant: GroupParticipantAr,
  records: readonly StudentAr[] = [],
) =>
  new GroupAdmissionDcs(participant, records, {
    schoolRoles: [],
    removedTopicStreamIds: new Set(),
  });

describe('GroupAdmissionDcs.requestJoin — заявка на вход', () => {
  it('основание есть (живая запись студента): заявка одобрена сама, событие joinApproved(basis)', () => {
    const participant = participantOf();

    const result = dcsOf(participant, [recordOf('active')]).requestJoin(T1);

    expect(expectOk(result)).toBe('changed');
    expect(participant.snapshot().request).toMatchObject({
      status: 'approved',
      by: 'basis',
    });
    expect(participant.pullEvents()).toEqual([approvedByBasis]);
  });

  it('основания нет (ни записей, ни ролей): заявка ждёт решения, событие joinRequested', () => {
    const participant = participantOf();

    const result = dcsOf(participant).requestJoin(T1);

    expect(expectOk(result)).toBe('changed');
    expect(participant.snapshot().request).toStrictEqual({
      status: 'pending',
      requestedAt: T1,
    });
    expect(participant.pullEvents()).toEqual([requested]);
  });

  it('отклонённая заявка основания не даёт: повторная заявка снова ждёт решения', () => {
    const participant = participantOf({ request: DECLINED });

    expectOk(dcsOf(participant).requestJoin(T1));

    expect(participant.snapshot().request).toMatchObject({ status: 'pending' });
    expect(participant.pullEvents()).toEqual([requested]);
  });
});

describe('GroupAdmissionDcs.noteJoined — вступление в группу', () => {
  it('основание есть (живая запись студента): тишина, участник не меняется', () => {
    const participant = participantOf();

    const result = dcsOf(participant, [recordOf('active')]).noteJoined(T1);

    expect(expectOk(result)).toBe('unchanged');
    expect(participant.snapshot()).toStrictEqual(stored());
    expect(participant.pullEvents()).toEqual([]);
  });

  it('основания нет (ни записей, ни ролей): вход в обход и событие outsiderJoined', () => {
    const participant = participantOf();

    const result = dcsOf(participant).noteJoined(T1);

    expect(expectOk(result)).toBe('changed');
    expect(participant.snapshot().outsider).toStrictEqual({ since: T1 });
    expect(participant.pullEvents()).toEqual([outsiderJoined]);
  });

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
});
