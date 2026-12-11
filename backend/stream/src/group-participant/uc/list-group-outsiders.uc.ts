import {
  type GroupOutsiderCandidate,
  GroupOutsidersDqs,
  ListGroupOutsidersUcDef,
  type StreamModuleDef,
} from '@u7-scl/domain/stream';
import { ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';
import { GroupFactsCollector } from '../group-facts.collector';

type Input = ParsedInputOf<typeof ListGroupOutsidersUcDef>;
type Loaded = { readonly candidates: readonly GroupOutsiderCandidate[] };

/**
 * «Участники без основания» (UI-38): грузит всех, у кого есть запись
 * о входе в обход, и по каждому — его записи студента и роли школы (основания
 * у каждого свои); кто виден — решает `GroupOutsidersDqs`. `key` — id
 * участника: адрес экрана решения.
 */
export class ListGroupOutsidersUc extends UseCaseFromDef<
  typeof ListGroupOutsidersUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListGroupOutsidersUcDef, deps, module);
  }

  protected async load() {
    const candidates = await new GroupFactsCollector(
      this.resolve,
    ).outsiderCandidates();
    return ok({ candidates });
  }

  protected async execute(_: Input, { candidates }: Loaded, __: UnitOfWork) {
    return ok(
      new GroupOutsidersDqs(candidates).outsiders().map((one) => ({
        key: one.participantId,
        userId: one.userId,
        since: one.since,
      })),
    );
  }
}
