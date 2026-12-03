import {
  AcceptGroupJoinUcDef,
  GroupAdmissionDcs,
  GroupParticipantAr,
  type GroupPersonFacts,
  type StreamModuleDef,
  type StudentAr,
} from '@u7-scl/domain/stream';
import { type Identified, ok, type Result } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps } from '../../stream.module';
import { GroupParticipantId } from '../group-participant-id';

type Input = ParsedInputOf<typeof AcceptGroupJoinUcDef>;

/** Вступивший и всё, по чему домен решает, есть ли у него основание. */
type Person = {
  readonly userId: string;
  readonly participant: GroupParticipantAr | undefined;
  readonly records: readonly StudentAr[];
  readonly facts: GroupPersonFacts;
};

type Loaded = { readonly person: Person | undefined };

/**
 * Вступление в группу студентов (В4): читает запись участника по id человека,
 * его записи студента и роли школы; решение — `GroupAdmissionDcs`, запись —
 * UoW. Участника нет — создаётся; без `userId` — пустой успех без чтений.
 */
export class AcceptGroupJoinUc extends UseCaseFromDef<
  typeof AcceptGroupJoinUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(AcceptGroupJoinUcDef, deps, module);
  }

  protected async load({ userId }: Input) {
    if (userId === undefined) return ok({ person: undefined });
    const [participant, records] = await Promise.all([
      this.resolve.participants.findById(GroupParticipantId.of(userId)),
      this.resolve.students.findByUser(userId),
    ]);
    return ok({
      person: {
        userId,
        participant,
        records,
        facts: this.factsOf(userId),
      },
    });
  }

  protected async execute(_: Input, { person }: Loaded, uow: UnitOfWork) {
    if (person === undefined) return ok({});
    const at = this.now();
    const participant = this.participantOf(person, at);
    if (!participant.ok) return participant;
    const joined = new GroupAdmissionDcs(
      participant.value,
      person.records,
      person.facts,
    ).noteJoined(at);
    if (!joined.ok) return joined;
    if (joined.value === 'unchanged') return ok({});
    uow.register(participant.value, this.resolve.participants);
    return ok({});
  }

  /** Запись вступившего: есть — как есть, нет — новая по id человека (П-1). */
  private participantOf(
    { userId, participant }: Person,
    at: number,
  ): Result<GroupParticipantAr, never> {
    return participant === undefined
      ? GroupParticipantAr.create(
          { uuid: GroupParticipantId.of(userId), userId },
          at,
        )
      : ok(participant);
  }

  /** Роли школы вступившего: основание остаться в группе. */
  private factsOf(userId: string): GroupPersonFacts {
    return {
      schoolRoles: this.resolve.school.rolesOf(userId),
      // Тем потоков нет до появления поля темы (Ф6): выпускник — основание.
      removedTopicStreamIds: new Set(),
    };
  }
}
