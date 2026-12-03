import { describe, expect, test } from 'bun:test';
import {
  AcceptGroupJoinUcDef,
  AcceptGroupLeaveUcDef,
  AcceptOutsiderLeaveUcDef,
  GroupParticipantEvents,
  ListGroupExclusionsUcDef,
  ListJoinApprovalsUcDef,
  ListJoinDeclinesUcDef,
  ListOutsiderExclusionsUcDef,
  ListStreamGroupExclusionsUcDef,
  RequestGroupJoinUcDef,
  StreamEvents,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { OPEN_SCHOOL_COMMUNITY } from './open-school-bot.community';
import { OPEN_SCHOOL_COMMUNITIES } from './open-school-communities.community';
import { OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY } from './open-school-student-group.community';

// Манифест группы студентов и общий манифест графа: у приложения один объект
// `ChatAppSpec.community` (D-UI-60), исполнителей в оболочке два — школьный и
// группы студентов (D-UI-59); объединение = школа + студенты, объекты те же.
// Ф5.2: к `joined` и `left` добавлены `requested` и второй `left`
// (участник группы), реакции `approve`, `decline` и `exclude` постороннего.
// Ф6: реакция `exclude` на удаление темы потока — тем же путём, что и по студенту.
// Ф7.3: реакция `exclude` на «Убрать» при пересмотре выпускников — тот же query.
// Находим по имени, а не по месту: порядок записей манифеста тест не фиксирует.

const signal = (name: string) =>
  (OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.signals ?? []).find(
    (one) => one.name === name,
  );

const reaction = (name: string) =>
  (OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions ?? []).find(
    (one) => one.name === name,
  );

describe('манифест группы студентов — сигналы', () => {
  test('studentJoined: вступление → acceptGroupJoin участника, вход — человек из сигнала', () => {
    expect(signal('studentJoined')).toMatchObject({
      name: 'studentJoined',
      signal: 'joined',
      uc: AcceptGroupJoinUcDef,
      input: { userId: 'person' },
    });
  });

  test('studentJoinRequested: заявка (requested) → requestGroupJoin, вход — человек из сигнала', () => {
    expect(signal('studentJoinRequested')).toMatchObject({
      name: 'studentJoinRequested',
      signal: 'requested',
      uc: RequestGroupJoinUcDef,
      input: { userId: 'person' },
    });
  });

  test('studentLeft: уход (left) → acceptGroupLeave студента, как раньше', () => {
    expect(signal('studentLeft')).toMatchObject({
      name: 'studentLeft',
      signal: 'left',
      uc: AcceptGroupLeaveUcDef,
      input: { userId: 'person' },
    });
  });

  test('studentOutsiderLeft: тот же уход (left) → acceptOutsiderLeave участника: вышедшего убирают из «Участников без основания»', () => {
    expect(signal('studentOutsiderLeft')).toMatchObject({
      name: 'studentOutsiderLeft',
      signal: 'left',
      uc: AcceptOutsiderLeaveUcDef,
      input: { userId: 'person' },
    });
  });

  test('сигналов ровно четыре, и ни у одного нет strangers: опознанность гарантирует регистрация гостя', () => {
    const signals = OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.signals ?? [];

    expect(signals.map((one) => one.name).toSorted()).toEqual([
      'studentJoinRequested',
      'studentJoined',
      'studentLeft',
      'studentOutsiderLeft',
    ]);
    for (const one of signals) expect(one.strangers).toBeUndefined();
  });
});

describe('манифест группы студентов — реакции', () => {
  test('studentExclusion: student.abandoned → список исключаемых → exclude группы студентов', () => {
    expect(reaction('studentExclusion')).toMatchObject({
      name: 'studentExclusion',
      event: StudentEvents.abandoned,
      uc: ListGroupExclusionsUcDef,
      input: { studentId: 'studentId' },
      operation: 'exclude',
      targets: { community: 'community', person: 'person' },
    });
  });

  test('studentPreferenceExclusion: student.nextPreferenceChosen → тот же UC и вход → тот же exclude и цели', () => {
    expect(reaction('studentPreferenceExclusion')).toMatchObject({
      name: 'studentPreferenceExclusion',
      event: StudentEvents.nextPreferenceChosen,
      uc: ListGroupExclusionsUcDef,
      input: { studentId: 'studentId' },
      operation: 'exclude',
      targets: { community: 'community', person: 'person' },
    });
  });

  test('topicRemovalExclusion: stream.topicRemoved → список исключаемых выпускников потока → exclude; вход — поток из события', () => {
    expect(reaction('topicRemovalExclusion')).toMatchObject({
      name: 'topicRemovalExclusion',
      event: StreamEvents.topicRemoved,
      uc: ListStreamGroupExclusionsUcDef,
      input: { streamId: 'streamId' },
      operation: 'exclude',
      targets: { community: 'community', person: 'person' },
    });
  });

  test('alumniRemovalExclusion: student.alumniRemoved → тот же список исключаемых студента → exclude; вход — запись из события', () => {
    expect(reaction('alumniRemovalExclusion')).toMatchObject({
      name: 'alumniRemovalExclusion',
      event: StudentEvents.alumniRemoved,
      uc: ListGroupExclusionsUcDef,
      input: { studentId: 'studentId' },
      operation: 'exclude',
      targets: { community: 'community', person: 'person' },
    });
  });

  test.each([
    [
      'groupJoinApproval',
      GroupParticipantEvents.joinApproved,
      ListJoinApprovalsUcDef,
      'approve',
    ],
    [
      'groupJoinDecline',
      GroupParticipantEvents.joinDeclined,
      ListJoinDeclinesUcDef,
      'decline',
    ],
    [
      'outsiderExclusion',
      GroupParticipantEvents.outsiderExcluded,
      ListOutsiderExclusionsUcDef,
      'exclude',
    ],
  ] as const)(
    'реакция %s: событие участника → его query → своя операция над человеком из состояния (person — из цели, не из входа)',
    (name, event, uc, operation) => {
      expect(reaction(name)).toMatchObject({
        name,
        event,
        uc,
        input: { participantId: 'participantId' },
        operation,
        targets: { community: 'community', person: 'person' },
      });
    },
  );

  test('реакций ровно семь: две прежних по студенту, три по решениям организатора, по одной на удаление темы потока и на «Убрать» выпускника', () => {
    const reactions = OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions ?? [];

    expect(reactions.map((one) => one.name).toSorted()).toEqual([
      'alumniRemovalExclusion',
      'groupJoinApproval',
      'groupJoinDecline',
      'outsiderExclusion',
      'studentExclusion',
      'studentPreferenceExclusion',
      'topicRemovalExclusion',
    ]);
  });
});

describe('OPEN_SCHOOL_COMMUNITIES: объединение для графа', () => {
  const school = OPEN_SCHOOL_COMMUNITY.signals ?? [];
  const students = OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.signals ?? [];

  test('сигналы = сигналы школы + сигналы группы студентов, в этом порядке, те же объекты', () => {
    const merged = OPEN_SCHOOL_COMMUNITIES.signals ?? [];

    expect(merged).toHaveLength(school.length + students.length);
    [...school, ...students].forEach((one, index) => {
      expect(merged[index]).toBe(one);
    });
  });

  test('реакции = реакции группы студентов, у школы реакций нет', () => {
    expect(OPEN_SCHOOL_COMMUNITY.reactions ?? []).toEqual([]);
    expect(OPEN_SCHOOL_COMMUNITIES.reactions).toEqual(
      OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions ?? [],
    );
    (OPEN_SCHOOL_COMMUNITIES.reactions ?? []).forEach((one, index) => {
      expect(one).toBe(
        (OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.reactions ?? [])[index] as never,
      );
    });
  });

  test('имена сигналов и реакций в объединении уникальны (CH-03)', () => {
    const names = [
      ...(OPEN_SCHOOL_COMMUNITIES.signals ?? []),
      ...(OPEN_SCHOOL_COMMUNITIES.reactions ?? []),
    ].map((one) => one.name);

    expect(new Set(names).size).toBe(names.length);
    expect(names.toSorted()).toEqual(
      [
        'joined',
        'botAdded',
        'left',
        'studentJoined',
        'studentJoinRequested',
        'studentLeft',
        'studentOutsiderLeft',
        'studentExclusion',
        'studentPreferenceExclusion',
        'groupJoinApproval',
        'groupJoinDecline',
        'outsiderExclusion',
        'topicRemovalExclusion',
        'alumniRemovalExclusion',
      ].toSorted(),
    );
  });
});
