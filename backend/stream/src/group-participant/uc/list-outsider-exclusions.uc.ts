import {
  type GroupMemberTarget,
  type GroupParticipantAr,
  ListOutsiderExclusionsUcDef,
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

type Input = ParsedInputOf<typeof ListOutsiderExclusionsUcDef>;
type Loaded = { readonly participant: GroupParticipantAr | undefined };

/**
 * Цель реакции `exclude` (В4, В11): query без субъекта берёт цель из текущего
 * состояния участника — вошедший снова не выводится из группы повторно.
 * Записи нет или исключения не было — пусто.
 */
export class ListOutsiderExclusionsUc extends UseCaseFromDef<
  typeof ListOutsiderExclusionsUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListOutsiderExclusionsUcDef, deps, module);
  }

  protected async load({ participantId }: Input) {
    return ok({
      participant: await this.resolve.participants.findById(participantId),
    });
  }

  protected async execute(_: Input, { participant }: Loaded, __: UnitOfWork) {
    if (participant?.isExcluded() !== true) return ok([]);
    const targets: GroupMemberTarget[] = [
      { community: STUDENT_GROUP_KEY, person: participant.personId() },
    ];
    return ok(targets);
  }
}
