import {
  ListTopicWarningRecipientsUcDef,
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

type Input = ParsedInputOf<typeof ListTopicWarningRecipientsUcDef>;

/** Поток из события и его выпускники; потока нет — кандидатов тоже. */
type Loaded = {
  readonly stream: StreamAr | undefined;
  readonly candidates: readonly TopicLeaverCandidate[];
};

/**
 * Кому личное предупреждение о завершении потока (Ф6, П-4): query получателей
 * уведомления, зовёт система без субъекта. Кандидатов собирает
 * `GroupFactsCollector`, кто из них потеряет основание — решает
 * `StreamTopicLeaversDqs` (и при живой теме, и без неё). Ничего не пишет.
 */
export class ListTopicWarningRecipientsUc extends UseCaseFromDef<
  typeof ListTopicWarningRecipientsUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListTopicWarningRecipientsUcDef, deps, module);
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
    return ok(
      new StreamTopicLeaversDqs(stream, candidates)
        .toWarn()
        .map((userId) => ({ userId })),
    );
  }
}
