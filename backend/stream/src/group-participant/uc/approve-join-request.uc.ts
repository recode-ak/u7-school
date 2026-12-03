import {
  ApproveJoinRequestUcDef,
  type GroupParticipantAr,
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

type Input = ParsedInputOf<typeof ApproveJoinRequestUcDef>;
type Loaded = { readonly participant: GroupParticipantAr | undefined };

/**
 * Одобрение заявки организатором (В4): запись грузится до Policy, чтобы отказ
 * права не раскрывал чужому, есть ли участник (нет — `NOT_FOUND` уже после
 * права). Переход — `GroupParticipantAr.approve`, запись — UoW.
 */
export class ApproveJoinRequestUc extends UseCaseFromDef<
  typeof ApproveJoinRequestUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ApproveJoinRequestUcDef, deps, module);
  }

  protected async load({ participantId }: Input) {
    return ok({
      participant: await this.resolve.participants.findById(participantId),
    });
  }

  protected async execute(
    { participantId }: Input,
    { participant }: Loaded,
    uow: UnitOfWork,
  ) {
    if (participant === undefined) {
      return err(GroupParticipantErrors.NOT_FOUND.make({ participantId }));
    }
    const approved = participant.approve(this.now());
    if (!approved.ok) return approved;
    uow.register(participant, this.resolve.participants);
    return ok({});
  }
}
