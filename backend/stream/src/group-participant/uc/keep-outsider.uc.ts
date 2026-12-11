import {
  GroupBasesDqs,
  type GroupParticipantAr,
  GroupParticipantErrors,
  type GroupPersonFacts,
  KeepOutsiderUcDef,
  type StreamModuleDef,
  type StudentAr,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';
import { GroupFactsCollector } from '../group-facts.collector';

type Input = ParsedInputOf<typeof KeepOutsiderUcDef>;

/** Запись участника (может не быть) и всё, по чему считаются его основания. */
type Loaded = {
  readonly participant: GroupParticipantAr | undefined;
  readonly records: readonly StudentAr[];
  readonly facts: GroupPersonFacts;
};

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
    const participant = await this.resolve.participants.findById(participantId);
    const userId = participant?.personId();
    const records =
      userId === undefined
        ? []
        : await this.resolve.students.findByUser(userId);
    const facts: GroupPersonFacts = await new GroupFactsCollector(
      this.resolve,
    ).person(userId, records);
    return ok({ participant, records, facts });
  }

  protected async execute(
    { participantId }: Input,
    { participant, records, facts }: Loaded,
    uow: UnitOfWork,
  ) {
    if (participant === undefined) {
      return err(GroupParticipantErrors.NOT_FOUND.make({ participantId }));
    }
    const hasBasis = new GroupBasesDqs(records, {
      ...facts,
      admittedByOrganizer: participant.isAdmittedByOrganizer(),
    }).hasBasis();
    const kept = participant.keep(hasBasis, this.now());
    if (!kept.ok) return kept;
    uow.register(participant, this.resolve.participants);
    return ok({});
  }
}
