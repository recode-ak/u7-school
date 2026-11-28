import {
  groupExclusionsFor,
  ListGroupExclusionsUcDef,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListGroupExclusionsUcDef>;

/**
 * Кого исключить из группы студентов: цель операции — ушедший студент,
 * решение «при любом уходе» — в домене (`groupExclusionsFor`). Репозиторий не
 * нужен: событие `abandoned` несёт всё, что требуется цели.
 */
export class ListGroupExclusionsUc extends UseCaseFromDef<
  typeof ListGroupExclusionsUcDef,
  StreamDeps,
  undefined,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListGroupExclusionsUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute({ userId }: Input, _: undefined, __: UnitOfWork) {
    return ok(groupExclusionsFor(userId));
  }
}
