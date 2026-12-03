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
  it('состав: UC, две реакции, два Job и зависимости', () => {
    const def = normalize(StreamModuleDef);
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
    ]);
  });

  it('чтения экранов видны UI (UI-11): заявка и список посторонних (Ф5.2), ссылка в группу (Ф5.3)', () => {
    expect(GetGroupJoinRequestUcDef.visible).toBe(true);
    expect(ListGroupOutsidersUcDef.visible).toBe(true);
    expect(GetGroupInviteUcDef.visible).toBe(true);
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
      'GroupAdmissionDcs',
      'GroupOutsidersDqs',
    ]) {
      expect(name in contract).toBe(false);
    }
  });
});
