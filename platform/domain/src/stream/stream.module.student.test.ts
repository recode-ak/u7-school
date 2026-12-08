import { describe, expect, it } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import * as v from 'valibot';
import * as contract from './contract';
import {
  ContinueSessionUcDef,
  EndSessionUcDef,
  GetGroupInviteUcDef,
  GetGroupJoinRequestUcDef,
  GetNextStreamNumberUcDef,
  ListGroupOutsidersUcDef,
  ReturnSessionUcDef,
  StartSessionUcDef,
  StreamModuleDef,
} from './contract';
import { StreamErrors } from './stream/stream.errors';
import { StudentErrors } from './student/student.errors';
import { StudentEvents } from './student/student.events';
import { StudentPolicy } from './student/student.policy';
import { StudentRules } from './student/student.rules';

const STUDENT_UC = [
  'enrollStudent',
  'approveEnrollmentRequest',
  'declineEnrollmentRequest',
  'listEnrollmentRequests',
  'completeStep',
  'completeStudent',
  'dropStudent',
  'markAbandoned',
  'getStudentByUser',
  'getStudentProgress',
  'getStudentHistory',
  'getStudentInactivity',
  'getActiveStudent',
  'acceptGroupLeave',
  'listGroupExclusions',
  'setNextPreference',
  'getStudentInStream',
  'listOwnStudents',
  'getEnrollmentAttempts',
  'listAlumniReview',
  'dismissAlumni',
  'keepAlumni',
  'startSession',
  'endSession',
  'continueSession',
  'returnSession',
];
const STREAM_UC = [
  'createStream',
  'activateStream',
  'completeStream',
  'archiveStream',
  'editStream',
  'getStream',
  'getStreamEnrollmentKey',
  'listStreams',
  'getStreamMembers',
  'getStreamProgress',
  'getStreamPresence',
  'getStreamStep',
  'getStreamLessonSteps',
  'previewStreamContentSync',
  'syncStreamContent',
  'listCourseMentors',
  'listStreamMentors',
  'listStreamGroupRecipients',
  'listAbandonmentRecipients',
  'listStreamGroupExclusions',
  'listStreamTopicPlaces',
  'listTopicWarningRecipients',
];

const GROUP_PARTICIPANT_UC = [
  'acceptGroupJoin',
  'requestGroupJoin',
  'approveJoinRequest',
  'declineJoinRequest',
  'excludeOutsider',
  'acceptOutsiderLeave',
  'getGroupJoinRequest',
  'getGroupInvite',
  'listGroupOutsiders',
  'listJoinApprovals',
  'listJoinDeclines',
  'listOutsiderExclusions',
  'listSchoolOrganizers',
];

const STREAM_NUMERATOR_UC = ['getNextStreamNumber'];

// Единственный тест состава модуля (TST-08): список UC и dependsOn ловят
// и новую операцию, и новую связь модулей.
describe('StreamModuleDef — состав', () => {
  it('состав: агрегаты, UC, две реакции, шесть Job и зависимости', () => {
    const def = normalize(StreamModuleDef);
    expect([...def.aggregates].sort()).toEqual([
      'enrollment-attempt',
      'group-participant',
      'group-review',
      'group-setup',
      'stream',
      'stream-numerator',
      'student',
    ]);
    expect([...def.useCases].sort()).toEqual(
      [
        ...STREAM_UC,
        ...STUDENT_UC,
        ...GROUP_PARTICIPANT_UC,
        ...STREAM_NUMERATOR_UC,
      ].sort(),
    );
    expect(def).toMatchObject({ dependsOn: ['user', 'course'] });
    expect([...def.reactions].sort()).toEqual([
      'createStreamTopic',
      'markStreamTopicFinished',
    ]);
    expect([...def.jobs].sort()).toEqual([
      'announceTopicRemovals',
      'checkStudentGroup',
      'inactivitySweep',
      'removeStreamTopics',
      'requestGroupReview',
      'sessionSweep',
    ]);
  });

  it('чтения экранов видны UI (UI-11): заявка и список посторонних, ссылка в группу, номер потока', () => {
    expect(GetGroupJoinRequestUcDef.visible).toBe(true);
    expect(ListGroupOutsidersUcDef.visible).toBe(true);
    expect(GetGroupInviteUcDef.visible).toBe(true);
    expect(GetNextStreamNumberUcDef.visible).toBe(true);
  });

  it('список студентов потока и история шагов видны UI (UI-11) — их читают экраны; оба открыты гостю и пользователю и оба — чтения', () => {
    const { GetStreamProgressUcDef, GetStudentHistoryUcDef } = contract;
    expect(GetStreamProgressUcDef).toMatchObject({
      type: 'query',
      callers: ['user', 'guest'],
      visible: true,
    });
    expect(GetStudentHistoryUcDef).toMatchObject({
      type: 'query',
      callers: ['user', 'guest'],
      visible: true,
    });
  });

  it('решение по заявке: approve и decline — команды пользователя, запрос заявок — чтение; все три скрыты от UI, пока их не вызывает экран (UI-11)', () => {
    expect(contract.ApproveEnrollmentRequestUcDef).toMatchObject({
      type: 'command',
      callers: ['user'],
      visible: false,
    });
    expect(contract.DeclineEnrollmentRequestUcDef).toMatchObject({
      type: 'command',
      callers: ['user'],
      visible: false,
    });
    expect(contract.ListEnrollmentRequestsUcDef).toMatchObject({
      type: 'query',
      visible: false,
    });
  });

  it('enrollStudent: правила в порядке «открыт → не ментор → не выбывал → нет заявки → попытки → живая запись → допуск → шаги», события enrolled и requested', () => {
    const { EnrollStudentUcDef } = contract;
    expect(EnrollStudentUcDef.rules?.map((rule) => rule.name)).toEqual([
      'streamOpen',
      'notStreamMentor',
      'notLeftThisStream',
      'noPendingRequest',
      'attemptsAvailable',
      'notStudyingElsewhere',
      'prerequisitePassed',
      'streamHasSteps',
    ]);
    expect(EnrollStudentUcDef.emits).toEqual([
      StudentEvents.enrolled,
      StudentEvents.requested,
    ]);
    expect(EnrollStudentUcDef.errors).toContain(StudentErrors.REQUEST_PENDING);
    expect(EnrollStudentUcDef.errors).toContain(StudentErrors.LEFT_THIS_STREAM);
    expect(EnrollStudentUcDef.errors).toContain(
      StudentErrors.ENROLLMENT_CLOSED,
    );
  });

  it('approveEnrollmentRequest: правила «нет живой записи» и «есть шаги», политика canDecideRequest, событие requestApproved', () => {
    const def = contract.ApproveEnrollmentRequestUcDef;
    expect(def.rules).toEqual([
      StudentRules.rules.notStudyingElsewhere,
      StudentRules.rules.streamHasSteps,
    ]);
    expect(def.policy).toBe(StudentPolicy.rules.canDecideRequest);
    expect(def.emits).toEqual([StudentEvents.requestApproved]);
    for (const error of [
      StudentErrors.NOT_FOUND,
      StreamErrors.NOT_FOUND,
      StudentErrors.REQUEST_NOT_PENDING,
      StudentErrors.ALREADY_STUDYING,
      StudentErrors.NO_STEPS,
    ]) {
      expect(def.errors).toContain(error);
    }
  });

  it('declineEnrollmentRequest: без правил, политика canDecideRequest, событие requestDeclined', () => {
    const def = contract.DeclineEnrollmentRequestUcDef;
    expect(def.rules ?? []).toEqual([]);
    expect(def.policy).toBe(StudentPolicy.rules.canDecideRequest);
    expect(def.emits).toEqual([StudentEvents.requestDeclined]);
    for (const error of [
      StudentErrors.NOT_FOUND,
      StreamErrors.NOT_FOUND,
      StudentErrors.REQUEST_NOT_PENDING,
    ]) {
      expect(def.errors).toContain(error);
    }
  });

  it('getStreamMembers: статус студента — только статус участника, заявка и отклонённая в ответе недопустимы', () => {
    const row = (status: string) => ({
      mentorId: '66666666-6666-4666-8666-666666666666',
      students: [
        {
          studentId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          userId: '5e3d1c2b-7a6f-4e8d-b9c0-a1f2e3d4c5b6',
          status,
          neverStarted: false,
          inProgress: true,
        },
      ],
    });
    const parse = (status: string) =>
      v.safeParse(contract.GetStreamMembersUcDef.output, row(status)).success;

    expect(parse('active')).toBe(true);
    expect(parse('abandoned')).toBe(true);
    expect(parse('requested')).toBe(false);
    expect(parse('declined')).toBe(false);
  });

  it('команды занятия видны UI (UI-11, UI-12): экраны учёбы и действия уведомлений вызывают их от имени человека', () => {
    expect(StartSessionUcDef.visible).toBe(true);
    expect(ContinueSessionUcDef.visible).toBe(true);
    expect(EndSessionUcDef.visible).toBe(true);
    expect(ReturnSessionUcDef.visible).toBe(true);
  });

  it('контракт не экспортирует классы и DQS (D-45)', () => {
    for (const name of [
      'StudentAr',
      'StreamAr',
      'StudentProgressDqs',
      'StreamMembersDqs',
      'StreamProgressDqs',
      'StreamLaunchDcs',
      'StepCompletionDcs',
      'StreamContentSyncDcs',
      'SnapshotDiffDqs',
      'GroupBasesDqs',
      'StreamTopicLeaversDqs',
      'OwnStudentDqs',
      'EnrollmentAttemptAr',
      'GroupParticipantAr',
      'GroupReviewAr',
      'GroupParticipantArDef',
      'GroupParticipantState',
      'GroupReviewArDef',
      'GroupReviewState',
      'StreamNumeratorAr',
      'StreamNumeratorArDef',
      'StreamNumeratorState',
      'GroupAdmissionDcs',
      'GroupOutsidersDqs',
      'AlumniReviewDqs',
    ]) {
      expect(name in contract).toBe(false);
    }
  });
});
