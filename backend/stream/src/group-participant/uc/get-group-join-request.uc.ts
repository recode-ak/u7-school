import {
  GetGroupJoinRequestUcDef,
  type GroupParticipantAr,
  GroupParticipantErrors,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import { type ParsedInputOf, UseCaseFromDef } from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof GetGroupJoinRequestUcDef>;
type Loaded = { readonly participant: GroupParticipantAr | undefined };

/**
 * Заявка для экрана решения (В4, В10): статус, человек, подавший её, и момент подачи. Записи
 * грузятся до Policy, чтобы отказ права не раскрывал чужому, есть ли участник;
 * нет записи или заявки — `NOT_FOUND`, читать нечего.
 */
export class GetGroupJoinRequestUc extends UseCaseFromDef<
  typeof GetGroupJoinRequestUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetGroupJoinRequestUcDef, deps, module);
  }

  protected async load({ participantId }: Input) {
    return ok({
      participant: await this.resolve.participants.findById(participantId),
    });
  }

  protected async execute({ participantId }: Input, { participant }: Loaded) {
    const request = participant?.joinRequest();
    if (participant === undefined || request === undefined) {
      return err(GroupParticipantErrors.NOT_FOUND.make({ participantId }));
    }
    return ok({
      userId: participant.personId(),
      status: request.status,
      requestedAt: request.requestedAt,
    });
  }
}
