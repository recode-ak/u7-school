import {
  GetGroupOutsiderUcDef,
  GroupOutsiderStatusDqs,
  type GroupParticipantAr,
  GroupParticipantErrors,
  type GroupPersonFacts,
  type StreamModuleDef,
  type StudentAr,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import { type ParsedInputOf, UseCaseFromDef } from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';
import { GroupFactsCollector } from '../group-facts.collector';

type Input = ParsedInputOf<typeof GetGroupOutsiderUcDef>;

/** Запись участника (может не быть) и всё, по чему считаются его основания. */
type Loaded = {
  readonly participant: GroupParticipantAr | undefined;
  readonly records: readonly StudentAr[];
  readonly facts: GroupPersonFacts;
};

/**
 * Участник без основания для карточки дела: человек, момент входа и решение
 * по нему (`GroupOutsiderStatusDqs`). Записи и роли читаются по человеку
 * участника, как у `excludeOutsider`; грузятся до Policy, чтобы отказ права
 * не раскрывал чужому, есть ли участник.
 */
export class GetGroupOutsiderUc extends UseCaseFromDef<
  typeof GetGroupOutsiderUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetGroupOutsiderUcDef, deps, module);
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
  ) {
    if (participant === undefined) {
      return err(GroupParticipantErrors.NOT_FOUND.make({ participantId }));
    }
    const status = new GroupOutsiderStatusDqs({
      participant,
      records,
      facts,
    }).status();
    const since = participant.outsiderSince();
    return ok({
      userId: participant.personId(),
      ...(since === undefined ? {} : { since }),
      status,
    });
  }
}
