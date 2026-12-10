import {
  GetUserStudyUcDef,
  SchoolDay,
  type StreamModuleDef,
  UserStudyDqs,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof GetUserStudyUcDef>;

/**
 * Сводка «Учёба» человека из входа (`userId` — выбор читателя, не субъект):
 * записи человека и сборка `UserStudyDqs` на зоне школы и `this.now()`. Ничего не пишет.
 */
export class GetUserStudyUc extends UseCaseFromDef<
  typeof GetUserStudyUcDef,
  StreamDeps,
  undefined,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetUserStudyUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute({ userId }: Input, _: undefined, __: UnitOfWork) {
    const { students, schoolZone } = this.resolve;
    const dqs = new UserStudyDqs(await students.findByUser(userId));
    return ok(dqs.build(new SchoolDay(schoolZone), this.now()));
  }
}
