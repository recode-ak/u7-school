import {
  type GroupMemberTarget,
  type GroupParticipantAr,
  ListJoinDeclinesUcDef,
  STUDENT_GROUP_KEY,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListJoinDeclinesUcDef>;
type Loaded = { readonly participant: GroupParticipantAr | undefined };

/**
 * Цель реакции `decline` (В4, В11): query без субъекта берёт цель из текущего
 * состояния участника — устаревшее событие не убирает того, чью заявку уже
 * одобрили. Записи нет или заявка не отклонена — пусто.
 */
export class ListJoinDeclinesUc extends UseCaseFromDef<
  typeof ListJoinDeclinesUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListJoinDeclinesUcDef, deps, module);
  }

  protected async load({ participantId }: Input) {
    return ok({
      participant: await this.resolve.participants.findById(participantId),
    });
  }

  protected async execute(_: Input, { participant }: Loaded, __: UnitOfWork) {
    if (participant?.isJoinDeclined() !== true) return ok([]);
    const targets: GroupMemberTarget[] = [
      { community: STUDENT_GROUP_KEY, person: participant.personId() },
    ];
    return ok(targets);
  }
}
