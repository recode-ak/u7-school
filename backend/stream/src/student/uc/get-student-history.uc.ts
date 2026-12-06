import {
  GetStudentHistoryUcDef,
  type StreamAr,
  StreamErrors,
  type StreamModuleDef,
  type StudentAr,
  StudentErrors,
  StudentProgressDqs,
} from '@u7-scl/domain/stream';
import { err, type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Loaded = { readonly student: StudentAr; readonly stream: StreamAr };
type Input = ParsedInputOf<typeof GetStudentHistoryUcDef>;

/**
 * История шагов студента по снимку его потока: запись другого потока —
 * `STUDENT_NOT_FOUND`. Публична (`allowAll`).
 */
export class GetStudentHistoryUc extends UseCaseFromDef<
  typeof GetStudentHistoryUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetStudentHistoryUcDef, deps, module);
  }

  protected async load({ streamId, studentId }: Input) {
    const stream = await this.resolve.streams.findById(streamId);
    if (!stream) return err(StreamErrors.NOT_FOUND.make({ streamId }));
    const student = await this.resolve.students.findById(studentId);
    if (!student?.belongsToStream(streamId)) {
      return StudentErrors.NOT_FOUND.err();
    }
    return ok({ student, stream });
  }

  protected async execute(
    _: Input,
    { student, stream }: Loaded,
    __: UnitOfWork,
  ) {
    return ok(
      new StudentProgressDqs(
        stream.view().contentSnapshot,
        student,
      ).buildStepHistory(),
    );
  }
}
