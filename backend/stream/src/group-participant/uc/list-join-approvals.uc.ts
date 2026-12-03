import {
  type GroupMemberTarget,
  type GroupParticipantAr,
  ListJoinApprovalsUcDef,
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

type Input = ParsedInputOf<typeof ListJoinApprovalsUcDef>;
type Loaded = { readonly participant: GroupParticipantAr | undefined };

/**
 * Цель реакции `approve` (В4, В11): query без субъекта берёт цель из текущего
 * состояния участника, а не из входа, — повтор устаревшего события не пускает
 * того, чью заявку уже отклонили. Записи нет или заявка не одобрена — пусто.
 */
export class ListJoinApprovalsUc extends UseCaseFromDef<
  typeof ListJoinApprovalsUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListJoinApprovalsUcDef, deps, module);
  }

  protected async load({ participantId }: Input) {
    return ok({
      participant: await this.resolve.participants.findById(participantId),
    });
  }

  protected async execute(_: Input, { participant }: Loaded, __: UnitOfWork) {
    if (participant?.isJoinApproved() !== true) return ok([]);
    const targets: GroupMemberTarget[] = [
      { community: STUDENT_GROUP_KEY, person: participant.personId() },
    ];
    return ok(targets);
  }
}
