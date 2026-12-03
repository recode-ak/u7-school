import {
  ListSchoolOrganizersUcDef,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListSchoolOrganizersUcDef>;

/**
 * Получатели уведомлений о заявках и посторонних (В4, В7, П-2): организаторы
 * школы из порта `school` в порядке списка сборки, не менторы потоков.
 */
export class ListSchoolOrganizersUc extends UseCaseFromDef<
  typeof ListSchoolOrganizersUcDef,
  StreamDeps,
  undefined,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListSchoolOrganizersUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute(_: Input, __: undefined, ___: UnitOfWork) {
    return ok(this.resolve.school.organizerIds().map((userId) => ({ userId })));
  }
}
