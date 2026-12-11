import {
  AcceptOutsiderLeaveUcDef,
  type GroupParticipantAr,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';
import { GroupParticipantId } from '../group-participant-id';

type Input = ParsedInputOf<typeof AcceptOutsiderLeaveUcDef>;
type Loaded = { readonly participant: GroupParticipantAr | undefined };

/**
 * Выход из группы студентов: запись ищется по id пары «человек + школа»
 * — id записи в событии нет. Вход в обход снимает `GroupParticipantAr.noteLeft`;
 * о ком не решали — событие `outsiderLeft` (публикует UoW); участника нет или
 * снимать нечего — пустой успех.
 */
export class AcceptOutsiderLeaveUc extends UseCaseFromDef<
  typeof AcceptOutsiderLeaveUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(AcceptOutsiderLeaveUcDef, deps, module);
  }

  protected async load({ userId }: Input) {
    return ok({
      participant: await this.resolve.participants.findById(
        GroupParticipantId.of(this.resolve.schoolId, userId),
      ),
    });
  }

  protected async execute(_: Input, { participant }: Loaded, uow: UnitOfWork) {
    if (participant === undefined) return ok({});
    const left = participant.noteLeft(this.now());
    if (!left.ok) return left;
    if (left.value === 'unchanged') return ok({});
    uow.register(participant, this.resolve.participants);
    return ok({});
  }
}
