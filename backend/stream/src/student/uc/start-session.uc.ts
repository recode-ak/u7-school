import {
  StartSessionUcDef,
  type StreamModuleDef,
  type StudentAr,
  StudentErrors,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Loaded = { readonly student: StudentAr };
type Input = ParsedInputOf<typeof StartSessionUcDef>;

export class StartSessionUc extends UseCaseFromDef<
  typeof StartSessionUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(StartSessionUcDef, deps, module);
  }

  protected async load({ studentId, streamId }: Input) {
    const student = await this.resolve.students.findById(studentId);
    if (!student?.belongsToStream(streamId)) {
      return StudentErrors.NOT_FOUND.err();
    }
    return ok({ student });
  }

  protected async execute(_: Input, { student }: Loaded, uow: UnitOfWork) {
    const started = student.startSession(this.now());
    if (!started.ok) return started;
    uow.register(student, this.resolve.students);
    return started;
  }
}
