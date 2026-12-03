import { StreamModuleDef } from '@u7-scl/domain/stream';
import type { SchoolRole, UserAr } from '@u7-scl/domain/user/contract';
import type { LocalZone } from '@u7-scl/kernel';
import type { ReadonlyAr } from 'dmg-core';
import { type ModuleDeps, ModuleFromDef, type ModuleMap } from 'dmg-core/app';
import type { EnrollmentAttemptRepo } from './enrollment-attempt/enrollment-attempt.repo';
import { GetEnrollmentAttemptsUc } from './enrollment-attempt/uc/get-enrollment-attempts.uc';
import type { StreamRepo } from './stream/stream.repo';
import { AcceptGroupJoinUc } from './stream/uc/accept-group-join.uc';
import { ActivateStreamUc } from './stream/uc/activate-stream.uc';
import { ArchiveStreamUc } from './stream/uc/archive-stream.uc';
import { CompleteStreamUc } from './stream/uc/complete-stream.uc';
import { CreateStreamUc } from './stream/uc/create-stream.uc';
import { EditStreamUc } from './stream/uc/edit-stream.uc';
import { GetStreamUc } from './stream/uc/get-stream.uc';
import { GetStreamEnrollmentKeyUc } from './stream/uc/get-stream-enrollment-key.uc';
import { GetStreamLessonStepsUc } from './stream/uc/get-stream-lesson-steps.uc';
import { GetStreamMembersUc } from './stream/uc/get-stream-members.uc';
import { GetStreamPresenceUc } from './stream/uc/get-stream-presence.uc';
import { GetStreamStepUc } from './stream/uc/get-stream-step.uc';
import { ListAbandonmentRecipientsUc } from './stream/uc/list-abandonment-recipients.uc';
import { ListCourseMentorsUc } from './stream/uc/list-course-mentors.uc';
import { ListStreamGroupRecipientsUc } from './stream/uc/list-stream-group-recipients.uc';
import { ListStreamMentorsUc } from './stream/uc/list-stream-mentors.uc';
import { ListStreamsUc } from './stream/uc/list-streams.uc';
import { PreviewStreamContentSyncUc } from './stream/uc/preview-stream-content-sync.uc';
import { SyncStreamContentUc } from './stream/uc/sync-stream-content.uc';
import { InactivitySweepJob } from './student/job/inactivity-sweep.job';
import type { StudentRepo } from './student/student.repo';
import { AcceptGroupLeaveUc } from './student/uc/accept-group-leave.uc';
import { CompleteStepUc } from './student/uc/complete-step.uc';
import { CompleteStudentUc } from './student/uc/complete-student.uc';
import { DropStudentUc } from './student/uc/drop-student.uc';
import { EnrollStudentUc } from './student/uc/enroll-student.uc';
import { GetActiveStudentUc } from './student/uc/get-active-student.uc';
import { GetStudentByUserUc } from './student/uc/get-student-by-user.uc';
import { GetStudentInStreamUc } from './student/uc/get-student-in-stream.uc';
import { GetStudentInactivityUc } from './student/uc/get-student-inactivity.uc';
import { GetStudentProgressUc } from './student/uc/get-student-progress.uc';
import { ListGroupExclusionsUc } from './student/uc/list-group-exclusions.uc';
import { MarkAbandonedUc } from './student/uc/mark-abandoned.uc';
import { SetNextPreferenceUc } from './student/uc/set-next-preference.uc';

/** Субъект потока: права спрашиваются у `UserAr` (`StreamPolicy`). */
export type StreamUser = ReadonlyAr<UserAr>;

/**
 * Порт школы для модуля потоков: роли человека (основание остаться в группе
 * студентов) и организаторы — получатели групповых уведомлений. Зависимость
 * модуля, не `dependsOn` Def.
 */
export type SchoolRosterPort = {
  organizerIds(): readonly string[];
  rolesOf(userId: string): readonly SchoolRole[];
};

/**
 * Резолвер модуля: платформа (фасад `course` — в `facades`, вызываемый UC — в
 * `calls`), репозитории потоков, студентов и попыток кодового слова, школа
 * приложения и её зона: день старта потока — день школы, а не зона человека
 * (ARC-14).
 */
export type StreamDeps = ModuleDeps & {
  readonly streams: StreamRepo;
  readonly students: StudentRepo;
  readonly attempts: EnrollmentAttemptRepo;
  readonly schoolId: string;
  readonly school: SchoolRosterPort;
  readonly schoolZone: LocalZone;
};

/** Карта «Def → класс» модуля stream (API-05); ER нет, Job — обход бездействующих студентов. */
export const streamMap = {
  useCases: {
    acceptGroupJoin: AcceptGroupJoinUc,
    createStream: CreateStreamUc,
    editStream: EditStreamUc,
    activateStream: ActivateStreamUc,
    completeStream: CompleteStreamUc,
    archiveStream: ArchiveStreamUc,
    getStream: GetStreamUc,
    getStreamEnrollmentKey: GetStreamEnrollmentKeyUc,
    listStreams: ListStreamsUc,
    getStreamMembers: GetStreamMembersUc,
    getStreamPresence: GetStreamPresenceUc,
    getStreamStep: GetStreamStepUc,
    getStreamLessonSteps: GetStreamLessonStepsUc,
    previewStreamContentSync: PreviewStreamContentSyncUc,
    syncStreamContent: SyncStreamContentUc,
    listCourseMentors: ListCourseMentorsUc,
    listStreamMentors: ListStreamMentorsUc,
    listStreamGroupRecipients: ListStreamGroupRecipientsUc,
    listAbandonmentRecipients: ListAbandonmentRecipientsUc,
    enrollStudent: EnrollStudentUc,
    completeStep: CompleteStepUc,
    completeStudent: CompleteStudentUc,
    dropStudent: DropStudentUc,
    markAbandoned: MarkAbandonedUc,
    getStudentByUser: GetStudentByUserUc,
    getStudentProgress: GetStudentProgressUc,
    getStudentInactivity: GetStudentInactivityUc,
    getActiveStudent: GetActiveStudentUc,
    acceptGroupLeave: AcceptGroupLeaveUc,
    listGroupExclusions: ListGroupExclusionsUc,
    setNextPreference: SetNextPreferenceUc,
    getStudentInStream: GetStudentInStreamUc,
    getEnrollmentAttempts: GetEnrollmentAttemptsUc,
  },
  reactions: {},
  jobs: { inactivitySweep: InactivitySweepJob },
} satisfies ModuleMap<typeof StreamModuleDef, StreamDeps, StreamUser>;

/**
 * Модуль потоков: поток, студент и попытки кодового слова на своих
 * репозиториях.
 */
export function createStreamModule(deps: StreamDeps) {
  return new ModuleFromDef<typeof StreamModuleDef, StreamDeps, StreamUser>(
    StreamModuleDef,
    streamMap,
    deps,
  );
}
