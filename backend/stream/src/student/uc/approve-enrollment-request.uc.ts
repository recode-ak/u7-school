import {
  ApproveEnrollmentRequestUcDef,
  type StreamAr,
  StreamErrors,
  type StreamModuleDef,
  type StudentAr,
  StudentErrors,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

/** Загруженное — контекст Policy `canDecideRequest`: заявка и поток. */
type Loaded = { readonly stream: StreamAr; readonly student: StudentAr };

/** Добытое после права — контекст правила `notStudyingElsewhere`. */
type Fetched = { readonly userStudents: readonly StudentAr[] };
type Input = ParsedInputOf<typeof ApproveEnrollmentRequestUcDef>;

/**
 * Первый шаг — из снимка потока на момент одобрения, а не из заявки.
 * `userStudents` — записи владельца без самой заявки: иначе повтор по
 * одобренной дал бы `ALREADY_STUDYING` вместо `REQUEST_NOT_PENDING` из Ar.
 */
export class ApproveEnrollmentRequestUc extends UseCaseFromDef<
  typeof ApproveEnrollmentRequestUcDef,
  StreamDeps,
  Loaded,
  StreamUser,
  Fetched
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ApproveEnrollmentRequestUcDef, deps, module);
  }

  protected async load({ studentId, streamId }: Input) {
    const { streams, students } = this.resolve;
    const stream = await streams.findById(streamId);
    if (!stream) return err(StreamErrors.NOT_FOUND.make({ streamId }));
    const student = await students.findById(studentId);
    if (!student?.belongsToStream(streamId)) {
      return StudentErrors.NOT_FOUND.err();
    }
    return ok({ stream, student });
  }

  /** Записи владельца — свой репозиторий, но нужны только правилам: после права. */
  protected override async fetch(_: Input, { student }: Loaded) {
    const owned = await this.resolve.students.findByUser(student.view().userId);
    return ok({ userStudents: owned.filter((it) => it.uuid !== student.uuid) });
  }

  protected async execute(
    _: Input,
    { stream, student }: Loaded,
    uow: UnitOfWork,
  ) {
    const firstStepId = stream.firstStepId();
    if (firstStepId === undefined) {
      // biome-ignore lint/plugin: ERR-01: недостижимо — правило streamHasSteps отказывает потоку без шагов до execute
      throw new Error('Правило streamHasSteps пропустило поток без шагов');
    }
    const approved = student.approve(
      firstStepId,
      stream.view().moduleId,
      this.now(),
    );
    if (!approved.ok) return approved;
    uow.register(student, this.resolve.students);
    return ok({});
  }
}
