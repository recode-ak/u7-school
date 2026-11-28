import {
  GroupExclusionsDqs,
  ListGroupExclusionsUcDef,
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

type Input = ParsedInputOf<typeof ListGroupExclusionsUcDef>;
type Loaded = {
  readonly left: StudentAr | undefined;
  readonly userRecords: readonly StudentAr[];
};

/**
 * Кого исключить из группы студентов (D-UI-59): query без субъекта сам читает
 * текущее состояние — запись из события и все записи её пользователя; решает
 * `GroupExclusionsDqs`. Записи нет — пустой ответ, не ошибка.
 */
export class ListGroupExclusionsUc extends UseCaseFromDef<
  typeof ListGroupExclusionsUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListGroupExclusionsUcDef, deps, module);
  }

  protected async load({ studentId }: Input) {
    const left = await this.resolve.students.findById(studentId);
    const userRecords =
      left === undefined
        ? []
        : await this.resolve.students.findByUser(left.view().userId);
    return ok({ left, userRecords });
  }

  protected async execute(
    _: Input,
    { left, userRecords }: Loaded,
    __: UnitOfWork,
  ) {
    return ok(new GroupExclusionsDqs(left, userRecords).exclusions());
  }
}
