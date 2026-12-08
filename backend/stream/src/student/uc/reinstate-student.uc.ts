import {
  ReinstateStudentUcDef,
  type StreamAr,
  StreamErrors,
  type StreamModuleDef,
  type StudentAr,
  StudentErrors,
  StudentReinstatementDcs,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

/** Загруженное — контекст Policy `canReinstate`: запись и поток. */
type Loaded = { readonly stream: StreamAr; readonly student: StudentAr };

/** Добытое после права — контекст правила `notStudyingElsewhere`. */
type Fetched = { readonly userStudents: readonly StudentAr[] };
type Input = ParsedInputOf<typeof ReinstateStudentUcDef>;

/**
 * `userStudents` — записи владельца без самой записи: иначе повтор по
 * вернувшемуся дал бы `ALREADY_STUDYING` вместо `NOT_ABANDONED` из Ar.
 */
export class ReinstateStudentUc extends UseCaseFromDef<
  typeof ReinstateStudentUcDef,
  StreamDeps,
  Loaded,
  StreamUser,
  Fetched
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ReinstateStudentUcDef, deps, module);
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
    const reinstated = new StudentReinstatementDcs(stream, student).reinstate(
      this.now(),
    );
    if (!reinstated.ok) return reinstated;
    uow.register(student, this.resolve.students);
    return ok({});
  }
}
