import { describe, expect, it } from 'bun:test';
import * as contract from './contract';

describe('StreamModuleDef — поверхность контракта (D-45)', () => {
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
      'UserStudyDqs',
      'UserMentoringDqs',
      'StudyCalendar',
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
      'SessionSwitchDcs',
      'SchoolStudentDqs',
    ]) {
      expect(name in contract).toBe(false);
    }
  });
});
