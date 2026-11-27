import {
  GetActiveStudentUcDef,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Loaded = { readonly userId: string };

type Input = ParsedInputOf<typeof GetActiveStudentUcDef>;

/** Первая живая запись пользователя и её поток; записи нет — пустой ответ. */
export class GetActiveStudentUc extends UseCaseFromDef<
  typeof GetActiveStudentUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetActiveStudentUcDef, deps, module);
  }

  /** Загруженное — контекст Policy `canReadActive`: чью запись спрашивают. */
  protected async load({ userId }: Input) {
    return ok({ userId });
  }

  protected async execute({ userId }: Input, _: Loaded, __: UnitOfWork) {
    const students = await this.resolve.students.findByUser(userId);
    const student = students.find((s) => s.isInProgress());
    if (!student) return ok({});
    const stream = await this.resolve.streams.findById(student.view().streamId);
    return ok({ student: student.view(), stream: stream?.view() });
  }
}
