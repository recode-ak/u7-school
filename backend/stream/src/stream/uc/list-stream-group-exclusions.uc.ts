import {
  ListStreamGroupExclusionsUcDef,
  type StreamAr,
  type StreamModuleDef,
  StreamTopicLeaversDqs,
  type TopicLeaverCandidate,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import { GroupFactsCollector } from '../../group-participant/group-facts.collector';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListStreamGroupExclusionsUcDef>;

/** Поток из события и его выпускники; потока нет — кандидатов тоже. */
type Loaded = {
  readonly stream: StreamAr | undefined;
  readonly candidates: readonly TopicLeaverCandidate[];
};

/**
 * Кого исключить из группы студентов после удаления темы потока (Ф6, В8):
 * query реакции сообщества, зовёт система без субъекта. Поток читается из
 * состояния — устаревшее событие (тема жива) никого не исключает; кандидатов
 * собирает `GroupFactsCollector`, решает `StreamTopicLeaversDqs`. Ничего не
 * пишет.
 */
export class ListStreamGroupExclusionsUc extends UseCaseFromDef<
  typeof ListStreamGroupExclusionsUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListStreamGroupExclusionsUcDef, deps, module);
  }

  protected async load({ streamId }: Input) {
    const stream = await this.resolve.streams.findById(streamId);
    const candidates =
      stream === undefined
        ? []
        : await new GroupFactsCollector(this.resolve).leaverCandidates(
            streamId,
          );
    return ok({ stream, candidates });
  }

  protected async execute(
    _: Input,
    { stream, candidates }: Loaded,
    __: UnitOfWork,
  ) {
    return ok(new StreamTopicLeaversDqs(stream, candidates).toExclude());
  }
}
