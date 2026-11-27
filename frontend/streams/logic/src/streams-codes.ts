import {
  ProgramLessonScreenDef,
  ProgramProjectScreenDef,
  ProgramStepScreenDef,
  StreamCardScreenDef,
  StreamCatalogScreenDef,
  StreamDetailsScreenDef,
  StreamEnrolledScreenDef,
  StreamEnrollScreenDef,
  StreamLeftScreenDef,
  StreamProgramScreenDef,
  StreamsUiModuleDef,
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
    // gen:codes
  ]);
