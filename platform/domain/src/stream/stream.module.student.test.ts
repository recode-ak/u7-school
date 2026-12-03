import { describe, expect, it } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import * as contract from './contract';
import {
  GetGroupInviteUcDef,
  GetGroupJoinRequestUcDef,
  ListGroupOutsidersUcDef,
  StreamModuleDef,
} from './contract';

const STUDENT_UC = [
  'enrollStudent',
  'completeStep',
  'completeStudent',
  'dropStudent',
  'markAbandoned',
  'getStudentByUser',
  'getStudentProgress',
  'getStudentInactivity',
  'getActiveStudent',
  'acceptGroupLeave',
  'listGroupExclusions',
  'setNextPreference',
  'getStudentInStream',
  'getEnrollmentAttempts',
  'listAlumniReview',
  'dismissAlumni',
  'keepAlumni',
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

// Единственный тест состава модуля (TST-08): список UC и dependsOn ловят
// и новую операцию, и новую связь модулей.
describe('StreamModuleDef — состав', () => {
  it('состав: агрегаты, UC, две реакции, три Job и зависимости', () => {
    const def = normalize(StreamModuleDef);
    expect([...def.aggregates].sort()).toEqual([
      'enrollment-attempt',
      'group-participant',
      'group-review',
      'stream',
      'student',
    ]);
    expect([...def.useCases].sort()).toEqual(
      [...STREAM_UC, ...STUDENT_UC, ...GROUP_PARTICIPANT_UC].sort(),
    );
    expect(def).toMatchObject({ dependsOn: ['user', 'course'] });
    expect([...def.reactions].sort()).toEqual([
      'createStreamTopic',
      'markStreamTopicFinished',
    ]);
    expect([...def.jobs].sort()).toEqual([
      'inactivitySweep',
      'removeStreamTopics',
      'requestGroupReview',
    ]);
  });

  it('чтения экранов видны UI (UI-11): заявка и список посторонних (Ф5.2), ссылка в группу (Ф5.3)', () => {
    expect(GetGroupJoinRequestUcDef.visible).toBe(true);
    expect(ListGroupOutsidersUcDef.visible).toBe(true);
    expect(GetGroupInviteUcDef.visible).toBe(true);
  });

  // `visible: true` (UI-11) — вместе с экраном пересмотра (Ф7.3), как у Ф5.1–Ф5.2
  it('пересмотр выпускников (Ф7.1): query и две команды доступны пользователю', () => {
    for (const def of [
      contract.ListAlumniReviewUcDef,
      contract.DismissAlumniUcDef,
      contract.KeepAlumniUcDef,
    ]) {
      expect(def.callers).toEqual(['user']);
    }
  });

  it('контракт не экспортирует классы и DQS (D-45)', () => {
    for (const name of [
      'StudentAr',
      'StreamAr',
      'StudentProgressDqs',
      'StreamMembersDqs',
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
      'GroupAdmissionDcs',
      'GroupOutsidersDqs',
      'AlumniReviewDqs',
    ]) {
      expect(name in contract).toBe(false);
    }
  });
});
