import {
  DeclineJoinRequestUcDef,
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

type Input = ParsedInputOf<typeof DeclineJoinRequestUcDef>;
type Loaded = { readonly participant: GroupParticipantAr | undefined };

/**
 * Отклонение заявки организатором (В4): запись грузится до Policy, чтобы отказ
 * права не раскрывал чужому, есть ли участник. Переход —
 * `GroupParticipantAr.decline`, запись — UoW; человеку бот не пишет (Р-11).
 */
export class DeclineJoinRequestUc extends UseCaseFromDef<
  typeof DeclineJoinRequestUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(DeclineJoinRequestUcDef, deps, module);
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
    const declined = participant.decline(this.now());
    if (!declined.ok) return declined;
    uow.register(participant, this.resolve.participants);
    return ok({});
  }
}
