import {
  GetStudentByUserUcDef,
  type StreamModuleDef,
  StudentErrors,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof GetStudentByUserUcDef>;

type Loaded = { readonly userId: string };

/**
 * Живая запись пользователя, иначе первая с исходом участника (отклонённая
 * заявка не в счёт); чужой — `ACCESS_DENIED`.
 */
export class GetStudentByUserUc extends UseCaseFromDef<
  typeof GetStudentByUserUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetStudentByUserUcDef, deps, module);
  }

  /** Загруженное — контекст Policy `canReadActive`: чью запись спрашивают. */
  protected async load({ userId }: Input) {
    return ok({ userId });
  }

  protected async execute({ userId }: Input, _: Loaded, __: UnitOfWork) {
    const students = await this.resolve.students.findByUser(userId);
    const found =
      students.find((s) => s.isInProgress()) ??
      students.find((s) => s.isTerminal() && s.isMember());
    if (!found) return StudentErrors.NOT_FOUND.err();
    return ok(found.view());
  }
}
