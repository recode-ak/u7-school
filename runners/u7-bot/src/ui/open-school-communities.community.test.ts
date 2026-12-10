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
import { OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY } from './open-school-student-group.community';

// Манифест группы студентов: вход UC и цели реакций, которых нет в состоянии
// (`docs:gen --check` держит имена, виды сигналов и события реакций, но не
// `input` и `targets`; состав и объединение манифестов — тоже он и `arch:check`,
// CH-03). Сигналы и реакции — по строке на элемент:
// к `joined` и `left` добавлены `requested` и второй `left`
// (участник группы), реакции `approve`, `decline` и `exclude` постороннего.
// реакция `exclude` на удаление темы потока — тем же путём, что и по студенту.
// реакция `exclude` на «Убрать» при пересмотре выпускников — тот же query.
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

  test('ни у одного сигнала нет strangers: человека без аккаунта отсекает сторож группы (`StudentGroupGuard`)', () => {
    for (const one of OPEN_SCHOOL_STUDENT_GROUP_COMMUNITY.signals ?? []) {
      expect(one.strangers).toBeUndefined();
    }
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
});
