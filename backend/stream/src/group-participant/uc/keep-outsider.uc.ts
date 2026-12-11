import {
  GroupBasesDqs,
  GroupParticipantErrors,
  KeepOutsiderUcDef,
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

type Input = ParsedInputOf<typeof KeepOutsiderUcDef>;

/** Участник с его записями студента и фактами оснований (может не быть). */
type Loaded = { readonly outsider: OutsiderLoaded | undefined };

/**
 * Решение оставить участника без основания: записи и роли читаются по
 * человеку участника, а не вызывающего; основания считает `GroupBasesDqs`,
 * состояние меняет `GroupParticipantAr.keep`. Запись грузится до Policy,
 * чтобы отказ права не раскрывал чужому, есть ли участник.
 */
export class KeepOutsiderUc extends UseCaseFromDef<
  typeof KeepOutsiderUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(KeepOutsiderUcDef, deps, module);
  }

  protected async load({ participantId }: Input) {
    const outsider = await new GroupFactsCollector(
      this.resolve,
    ).outsiderCandidate(participantId);
    return ok({ outsider });
  }

  protected async execute(
    { participantId }: Input,
    { outsider }: Loaded,
    uow: UnitOfWork,
  ) {
    if (outsider === undefined) {
      return err(GroupParticipantErrors.NOT_FOUND.make({ participantId }));
    }
    const { participant, records, facts } = outsider;
    const hasBasis = new GroupBasesDqs(records, facts).hasBasis();
    const kept = participant.keep(hasBasis, this.now());
    if (!kept.ok) return kept;
    uow.register(participant, this.resolve.participants);
    return ok({});
  }
}
