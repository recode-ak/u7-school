import {
  AlumniReviewDueNotificationDef,
  AlumniReviewScreenDef,
  CandidateNoticeNotificationDef,
  GroupJoinRequestNotificationDef,
  GroupOutsidersScreenDef,
  GroupRequestScreenDef,
  ProgramLessonScreenDef,
  ProgramProjectScreenDef,
  ProgramStepScreenDef,
  RemoveCandidateScreenDef,
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamCompletedNotificationDef,
  StreamCreateScreenDef,
  StreamDetailsScreenDef,
  StreamEnrolledScreenDef,
  StreamEnrollScreenDef,
  StreamLeftScreenDef,
  StreamModulePickScreenDef,
  StreamNextScreenDef,
  StreamProgramScreenDef,
  StreamsUiModuleDef,
  StreamTopicFinishedNotificationDef,
  StreamTopicWelcomeNotificationDef,
  StudentGroupLeftNotificationDef,
  StudentGroupOutsiderNotificationDef,
  StudentGroupSetupNotificationDef,
  StudentLeftNotificationDef,
  StudentRemovedNotificationDef,
  StudyStalledNotificationDef,
  TopicRemovalSoonNotificationDef,
} from '@u7-scl/ui';
import { CodeLoader, CodeLoaders } from 'dmg-ui';
// gen:imports

/** Реестр кода модуля `streams`. */
export const streamsCodes = (): CodeLoaders =>
  CodeLoaders.of(StreamsUiModuleDef, [
    CodeLoader.screen(
      StreamCatalogScreenDef,
      async () =>
        new (
          await import('./browse-streams/stream-catalog.scode')
        ).StreamCatalogScreenCode(),
    ),
    CodeLoader.screen(
      StreamCardScreenDef,
      async () =>
        new (
          await import('./view-stream/stream-card.scode')
        ).StreamCardScreenCode(),
    ),
    CodeLoader.screen(
      StreamDetailsScreenDef,
      async () =>
        new (
          await import('./view-stream/stream-details.scode')
        ).StreamDetailsScreenCode(),
    ),
    CodeLoader.screen(
      StreamProgramScreenDef,
      async () =>
        new (
          await import('./view-stream/stream-program.scode')
        ).StreamProgramScreenCode(),
    ),
    CodeLoader.screen(
      ProgramProjectScreenDef,
      async () =>
        new (
          await import('./view-stream/program-project.scode')
        ).ProgramProjectScreenCode(),
    ),
    CodeLoader.screen(
      ProgramLessonScreenDef,
      async () =>
        new (
          await import('./view-stream/program-lesson.scode')
        ).ProgramLessonScreenCode(),
    ),
    CodeLoader.screen(
      ProgramStepScreenDef,
      async () =>
        new (
          await import('./view-stream/program-step.scode')
        ).ProgramStepScreenCode(),
    ),
    CodeLoader.screen(
      StreamEnrollScreenDef,
      async () =>
        new (
          await import('./enroll-in-stream/stream-enroll.scode')
        ).StreamEnrollScreenCode(),
    ),
    CodeLoader.screen(
      StreamEnrolledScreenDef,
      async () =>
        new (
          await import('./enroll-in-stream/stream-enrolled.scode')
        ).StreamEnrolledScreenCode(),
    ),
    CodeLoader.screen(
      StreamLeftScreenDef,
      async () =>
        new (
          await import('./view-stream/stream-left.scode')
        ).StreamLeftScreenCode(),
    ),
    CodeLoader.screen(
      RemoveCandidateScreenDef,
      async () =>
        new (
          await import('./manage-stream/remove-candidate.scode')
        ).RemoveCandidateScreenCode(),
    ),
    CodeLoader.notification(
      StudyStalledNotificationDef,
      async () =>
        new (
          await import('./manage-stream/study-stalled.ncode')
        ).StudyStalledNotificationCode(),
    ),
    CodeLoader.notification(
      CandidateNoticeNotificationDef,
      async () =>
        new (
          await import('./manage-stream/candidate-notice.ncode')
        ).CandidateNoticeNotificationCode(),
    ),
    CodeLoader.notification(
      StudentRemovedNotificationDef,
      async () =>
        new (
          await import('./manage-stream/student-removed.ncode')
        ).StudentRemovedNotificationCode(),
    ),
    CodeLoader.notification(
      StudentLeftNotificationDef,
      async () =>
        new (
          await import('./manage-stream/student-left.ncode')
        ).StudentLeftNotificationCode(),
    ),
    CodeLoader.notification(
      StudentGroupOutsiderNotificationDef,
      async () =>
        new (
          await import('./student-group/student-group-outsider.ncode')
        ).StudentGroupOutsiderNotificationCode(),
    ),
    CodeLoader.notification(
      StudentGroupSetupNotificationDef,
      async () =>
        new (
          await import('./student-group/student-group-setup.ncode')
        ).StudentGroupSetupNotificationCode(),
    ),
    CodeLoader.notification(
      StudentGroupLeftNotificationDef,
      async () =>
        new (
          await import('./manage-stream/student-group-left.ncode')
        ).StudentGroupLeftNotificationCode(),
    ),
    CodeLoader.screen(
      StreamModulePickScreenDef,
      async () =>
        new (
          await import('./new-stream/stream-module-pick.scode')
        ).StreamModulePickScreenCode(),
    ),
    CodeLoader.screen(
      StreamCreateScreenDef,
      async () =>
        new (
          await import('./new-stream/stream-create.scode')
        ).StreamCreateScreenCode(),
    ),
    CodeLoader.screen(
      StreamNextScreenDef,
      async () =>
        new (
          await import('./choose-next/stream-next.scode')
        ).StreamNextScreenCode(),
    ),
    CodeLoader.screen(
      GroupRequestScreenDef,
      async () =>
        new (
          await import('./decide-group-join/group-request.scode')
        ).GroupRequestScreenCode(),
    ),
    CodeLoader.screen(
      GroupOutsidersScreenDef,
      async () =>
        new (
          await import('./review-outsiders/group-outsiders.scode')
        ).GroupOutsidersScreenCode(),
    ),
    CodeLoader.screen(
      AlumniReviewScreenDef,
      async () =>
        new (
          await import('./review-alumni/alumni-review.scode')
        ).AlumniReviewScreenCode(),
    ),
    CodeLoader.notification(
      AlumniReviewDueNotificationDef,
      async () =>
        new (
          await import('./review-alumni/alumni-review-due.ncode')
        ).AlumniReviewDueNotificationCode(),
    ),
    CodeLoader.notification(
      GroupJoinRequestNotificationDef,
      async () =>
        new (
          await import('./student-group/group-join-request.ncode')
        ).GroupJoinRequestNotificationCode(),
    ),
    CodeLoader.notification(
      StreamTopicFinishedNotificationDef,
      async () =>
        new (
          await import('./manage-stream/stream-topic-finished.ncode')
        ).StreamTopicFinishedNotificationCode(),
    ),
    CodeLoader.notification(
      StreamTopicWelcomeNotificationDef,
      async () =>
        new (
          await import('./manage-stream/stream-topic-welcome.ncode')
        ).StreamTopicWelcomeNotificationCode(),
    ),
    CodeLoader.notification(
      StreamCompletedNotificationDef,
      async () =>
        new (
          await import('./manage-stream/stream-completed.ncode')
        ).StreamCompletedNotificationCode(),
    ),
    CodeLoader.notification(
      TopicRemovalSoonNotificationDef,
      async () =>
        new (
          await import('./manage-stream/topic-removal-soon.ncode')
        ).TopicRemovalSoonNotificationCode(),
    ),
    // gen:codes
  ]);
