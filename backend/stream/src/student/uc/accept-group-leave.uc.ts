import {
  AcceptGroupLeaveUcDef,
  type StreamModuleDef,
  type StudentAr,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof AcceptGroupLeaveUcDef>;
type Loaded = { readonly student: StudentAr | undefined };

/**
 * Уход из группы студентов школы (правка П-2): событие `leftGroup` на живой
 * записи студента. Выбывшему и не студенту — пустой успех: уход из группы не
 * уход с потока, статус записи не меняется.
 */
export class AcceptGroupLeaveUc extends UseCaseFromDef<
  typeof AcceptGroupLeaveUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(AcceptGroupLeaveUcDef, deps, module);
  }

  /** Живая запись пользователя — «студент школы» (П-2); инвариант — одна. */
  protected async load({ userId }: Input) {
    const records = await this.resolve.students.findByUser(userId);
    return ok({ student: records.find((record) => record.isInProgress()) });
  }

  protected async execute(_: Input, { student }: Loaded, uow: UnitOfWork) {
    if (student === undefined) return ok({});
    const noted = student.noteLeftGroup(this.now());
    if (!noted.ok) return noted;
    uow.register(student, this.resolve.students);
    return ok({});
  }
}
