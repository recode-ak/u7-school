import {
  GetGroupRequestLinkUcDef,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { type Caller, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';
import { GroupParticipantId } from '../group-participant-id';

type Input = ParsedInputOf<typeof GetGroupRequestLinkUcDef>;

/** Есть ли запись участника группы у вызывающего. */
type Loaded = { readonly hasRecord: boolean };

/**
 * Ссылка школы на группу с заявкой: запись участника вызывающего есть —
 * ссылка порта школы, иначе пусто. Запись участника не удаляется никогда, а
 * `outsider` снимается выходом — поэтому смотрим на запись, а не на
 * «исключён». Ничего не пишет.
 */
export class GetGroupRequestLinkUc extends UseCaseFromDef<
  typeof GetGroupRequestLinkUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetGroupRequestLinkUcDef, deps, module);
  }

  protected async load(_: Input, caller: Caller<StreamUser>) {
    const participant = await this.resolve.participants.findById(
      GroupParticipantId.of(this.resolve.schoolId, this.subject(caller).uuid),
    );
    return ok({ hasRecord: participant !== undefined });
  }

  protected async execute(_: Input, { hasRecord }: Loaded, __: UnitOfWork) {
    if (!hasRecord) return ok({});
    const requestUrl = this.resolve.school.groupInviteUrl();
    return ok(requestUrl === undefined ? {} : { requestUrl });
  }
}
