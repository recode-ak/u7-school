import {
  GetStudentInactivityUcDef,
  type StreamModuleDef,
  type StudentAr,
  StudentErrors,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import { type ParsedInputOf, UseCaseFromDef } from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof GetStudentInactivityUcDef>;
type Loaded = { readonly student: StudentAr };

/**
 * Дни без активности студента на момент запроса: запись ищется по
 * `studentId` и должна относиться к потоку `streamId` — параметры адреса
 * экрана не доверенные, поэтому чужая запись — `NOT_FOUND`.
 */
export class GetStudentInactivityUc extends UseCaseFromDef<
  typeof GetStudentInactivityUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetStudentInactivityUcDef, deps, module);
  }

  protected async load({ streamId, studentId }: Input) {
    const student = await this.resolve.students.findById(studentId);
    if (!student?.belongsToStream(streamId)) {
      return StudentErrors.NOT_FOUND.err();
    }
    return ok({ student });
  }

  protected async execute({ studentId }: Input, { student }: Loaded) {
    const { userId } = student.view();
    return ok({
      studentId,
      userId,
      inProgress: student.isInProgress(),
      inactiveDays: student.inactiveDays(this.now()),
    });
  }
}
