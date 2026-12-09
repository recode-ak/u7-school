import {
  GetUserMentoringUcDef,
  type StreamModuleDef,
  UserMentoringDqs,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof GetUserMentoringUcDef>;

/**
 * Сводка «Менторство» человека из входа: его потоки и записи каждого потока,
 * сборка `UserMentoringDqs`. Ничего не пишет.
 */
export class GetUserMentoringUc extends UseCaseFromDef<
  typeof GetUserMentoringUcDef,
  StreamDeps,
  undefined,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetUserMentoringUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute({ userId }: Input, _: undefined, __: UnitOfWork) {
    const { students, streams } = this.resolve;
    const own = await streams.findAll({ mentorId: userId });
    const records = (
      await Promise.all(own.map((stream) => students.findByStream(stream.uuid)))
    ).flat();
    return ok(new UserMentoringDqs(own, records).build());
  }
}
