import {
  ExcludeOutsiderUcDef,
  GroupBasesDqs,
  GroupParticipantErrors,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';
import {
  GroupFactsCollector,
  type OutsiderLoaded,
} from '../group-facts.collector';

type Input = ParsedInputOf<typeof ExcludeOutsiderUcDef>;

/** Участник с его записями студента и фактами оснований (может не быть). */
type Loaded = { readonly outsider: OutsiderLoaded | undefined };

/**
 * Исключение постороннего: записи и роли читаются по человеку
 * участника, а не вызывающего; основания считает `GroupBasesDqs`, состояние
 * меняет `GroupParticipantAr.exclude` (слово организатора, если есть, уходит в него). Запись грузится до Policy, чтобы отказ
 * права не раскрывал чужому, есть ли участник.
 */
export class ExcludeOutsiderUc extends UseCaseFromDef<
  typeof ExcludeOutsiderUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ExcludeOutsiderUcDef, deps, module);
  }

  protected async load({ participantId }: Input) {
    const outsider = await new GroupFactsCollector(
      this.resolve,
    ).outsiderCandidate(participantId);
    return ok({ outsider });
  }

  protected async execute(
    { participantId, note }: Input,
    { outsider }: Loaded,
    uow: UnitOfWork,
  ) {
    if (outsider === undefined) {
      return err(GroupParticipantErrors.NOT_FOUND.make({ participantId }));
    }
    const { participant, records, facts } = outsider;
    const hasBasis = new GroupBasesDqs(records, facts).hasBasis();
    const excluded = participant.exclude(hasBasis, note, this.now());
    if (!excluded.ok) return excluded;
    uow.register(participant, this.resolve.participants);
    return ok({});
  }
}
