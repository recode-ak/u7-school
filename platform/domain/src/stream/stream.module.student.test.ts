import { describe, expect, it } from 'bun:test';
import { normalize } from 'dmg-core/graph';
import * as contract from './contract';
import { StreamModuleDef } from './contract';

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
  'acceptGroupJoin',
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
];

// Единственный тест состава модуля (TST-08): список UC и dependsOn ловят
// и новую операцию, и новую связь модулей.
describe('StreamModuleDef — состав', () => {
  it('33 UC, Job, реакции и зависимости', () => {
    const def = normalize(StreamModuleDef);
    expect([...def.useCases].sort()).toEqual(
      [...STREAM_UC, ...STUDENT_UC].sort(),
    );
    expect(def).toMatchObject({
      dependsOn: ['user', 'course'],
      reactions: [],
      jobs: ['inactivitySweep'],
    });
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
      'OwnStudentDqs',
      'EnrollmentAttemptAr',
    ]) {
      expect(name in contract).toBe(false);
    }
  });
});
