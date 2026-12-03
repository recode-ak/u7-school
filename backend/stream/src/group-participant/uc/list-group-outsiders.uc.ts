import {
  type GroupOutsiderCandidate,
  GroupOutsidersDqs,
  type GroupPersonFacts,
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

type Input = ParsedInputOf<typeof ListGroupOutsidersUcDef>;
type Loaded = { readonly candidates: readonly GroupOutsiderCandidate[] };

/**
 * «Участники без основания» (В4, В10, UI-38): грузит всех, у кого есть запись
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
    const outsiders = await this.resolve.participants.findOutsiders();
    const candidates: GroupOutsiderCandidate[] = [];
    for (const participant of outsiders) {
      const userId = participant.personId();
      const facts: GroupPersonFacts = {
        schoolRoles: this.resolve.school.rolesOf(userId),
        // Тем потоков нет до появления поля темы (Ф6): выпускник — основание.
        removedTopicStreamIds: new Set(),
      };
      candidates.push({
        participant,
        records: await this.resolve.students.findByUser(userId),
        facts,
      });
    }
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
