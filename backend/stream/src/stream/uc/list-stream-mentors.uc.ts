import {
  ListStreamMentorsUcDef,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListStreamMentorsUcDef>;

/**
 * Ментор потока — получатель уведомлений по потоку. Потока нет — пустой
 * ответ: получателей просто нет, отказ не нужен.
 */
export class ListStreamMentorsUc extends UseCaseFromDef<
  typeof ListStreamMentorsUcDef,
  StreamDeps,
  undefined,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListStreamMentorsUcDef, deps, module);
  }

  protected async load() {
    return ok(undefined);
  }

  protected async execute({ streamId }: Input, _: undefined, __: UnitOfWork) {
    const stream = await this.resolve.streams.findById(streamId);
    if (!stream) return ok([]);
    return ok([{ mentorId: stream.mentorId() }]);
  }
}
