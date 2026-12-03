import { CourseModuleDef } from '@u7-scl/domain/course/contract';
import { UserModuleDef } from '@u7-scl/domain/user/contract';
import { ModuleDef } from 'dmg-core';
import { EnrollmentAttemptArDef } from './enrollment-attempt/enrollment-attempt.ar';
import { GetEnrollmentAttemptsUcDef } from './enrollment-attempt/uc/get-enrollment-attempts.uc';
import { StreamArDef } from './stream/stream.ar';
import { AcceptGroupJoinUcDef } from './stream/uc/accept-group-join.uc';
import { ActivateStreamUcDef } from './stream/uc/activate-stream.uc';
import { ArchiveStreamUcDef } from './stream/uc/archive-stream.uc';
import { CompleteStreamUcDef } from './stream/uc/complete-stream.uc';
import { CreateStreamUcDef } from './stream/uc/create-stream.uc';
import { EditStreamUcDef } from './stream/uc/edit-stream.uc';
import { GetStreamUcDef } from './stream/uc/get-stream.uc';
import { GetStreamEnrollmentKeyUcDef } from './stream/uc/get-stream-enrollment-key.uc';
import { GetStreamLessonStepsUcDef } from './stream/uc/get-stream-lesson-steps.uc';
import { GetStreamMembersUcDef } from './stream/uc/get-stream-members.uc';
import { GetStreamPresenceUcDef } from './stream/uc/get-stream-presence.uc';
import { GetStreamStepUcDef } from './stream/uc/get-stream-step.uc';
import { ListAbandonmentRecipientsUcDef } from './stream/uc/list-abandonment-recipients.uc';
import { ListCourseMentorsUcDef } from './stream/uc/list-course-mentors.uc';
import { ListStreamGroupRecipientsUcDef } from './stream/uc/list-stream-group-recipients.uc';
import { ListStreamMentorsUcDef } from './stream/uc/list-stream-mentors.uc';
import { ListStreamsUcDef } from './stream/uc/list-streams.uc';
import { PreviewStreamContentSyncUcDef } from './stream/uc/preview-stream-content-sync.uc';
import { SyncStreamContentUcDef } from './stream/uc/sync-stream-content.uc';
import { InactivitySweepJobDef } from './student/job/inactivity-sweep.job';
import { StudentArDef } from './student/student.ar';
import { AcceptGroupLeaveUcDef } from './student/uc/accept-group-leave.uc';
import { CompleteStepUcDef } from './student/uc/complete-step.uc';
import { CompleteStudentUcDef } from './student/uc/complete-student.uc';
import { DropStudentUcDef } from './student/uc/drop-student.uc';
import { EnrollStudentUcDef } from './student/uc/enroll-student.uc';
import { GetActiveStudentUcDef } from './student/uc/get-active-student.uc';
import { GetStudentByUserUcDef } from './student/uc/get-student-by-user.uc';
import { GetStudentInStreamUcDef } from './student/uc/get-student-in-stream.uc';
import { GetStudentInactivityUcDef } from './student/uc/get-student-inactivity.uc';
import { GetStudentProgressUcDef } from './student/uc/get-student-progress.uc';
import { ListGroupExclusionsUcDef } from './student/uc/list-group-exclusions.uc';
import { MarkAbandonedUcDef } from './student/uc/mark-abandoned.uc';
import { SetNextPreferenceUcDef } from './student/uc/set-next-preference.uc';

/**
 * Модуль потоков: поток (19 UC), студент (14 UC, Job бездействия) и попытки
 * ввода кодового слова.
 */
export const StreamModuleDef = ModuleDef.define({
  name: 'stream',
  label: 'Потоки',
  description: 'Потоки обучения по модулям курсов и участие студентов в них.',
  dependsOn: [UserModuleDef, CourseModuleDef],
  aggregates: [StreamArDef, StudentArDef, EnrollmentAttemptArDef],
  useCases: [
    AcceptGroupJoinUcDef,
    CreateStreamUcDef,
    EditStreamUcDef,
    ActivateStreamUcDef,
    CompleteStreamUcDef,
    ArchiveStreamUcDef,
    GetStreamUcDef,
    GetStreamEnrollmentKeyUcDef,
    ListStreamsUcDef,
    GetStreamMembersUcDef,
    GetStreamPresenceUcDef,
    GetStreamStepUcDef,
    GetStreamLessonStepsUcDef,
    PreviewStreamContentSyncUcDef,
    SyncStreamContentUcDef,
    ListCourseMentorsUcDef,
    ListStreamMentorsUcDef,
    ListStreamGroupRecipientsUcDef,
    ListAbandonmentRecipientsUcDef,
    EnrollStudentUcDef,
    CompleteStepUcDef,
    CompleteStudentUcDef,
    DropStudentUcDef,
    MarkAbandonedUcDef,
    GetStudentByUserUcDef,
    GetStudentProgressUcDef,
    GetStudentInactivityUcDef,
    GetActiveStudentUcDef,
    AcceptGroupLeaveUcDef,
    ListGroupExclusionsUcDef,
    SetNextPreferenceUcDef,
    GetStudentInStreamUcDef,
    GetEnrollmentAttemptsUcDef,
  ],
  reactions: [],
  jobs: [InactivitySweepJobDef],
});
