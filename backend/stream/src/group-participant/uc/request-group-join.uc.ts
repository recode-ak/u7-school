import {
  GroupAdmissionDcs,
  GroupParticipantAr,
  type GroupPersonFacts,
  RequestGroupJoinUcDef,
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

type Input = ParsedInputOf<typeof RequestGroupJoinUcDef>;

/** Подавший заявку: запись участника (если есть), его записи студента и роли. */
type Loaded = {
  readonly userId: string;
  readonly participant: GroupParticipantAr | undefined;
  readonly records: readonly StudentAr[];
  readonly facts: GroupPersonFacts;
};

/**
 * Заявка на вход в группу студентов (В4): читает запись участника по id
 * человека, его записи студента и роли школы; решение — `GroupAdmissionDcs`,
 * запись — UoW. Участника нет — создаётся: заявка пишется новой записью.
 */
export class RequestGroupJoinUc extends UseCaseFromDef<
  typeof RequestGroupJoinUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(RequestGroupJoinUcDef, deps, module);
  }

  protected async load({ userId }: Input) {
    const [participant, records] = await Promise.all([
      this.resolve.participants.findById(
        GroupParticipantId.of(this.resolve.schoolId, userId),
      ),
      this.resolve.students.findByUser(userId),
    ]);
    const facts: GroupPersonFacts = {
      schoolRoles: this.resolve.school.rolesOf(userId),
      // Тем потоков нет до появления поля темы (Ф6): выпускник — основание.
      removedTopicStreamIds: new Set(),
    };
    return ok({ userId, participant, records, facts });
  }

  protected async execute(
    _: Input,
    { userId, participant, records, facts }: Loaded,
    uow: UnitOfWork,
  ) {
    const at = this.now();
    const record = this.participantOf(userId, participant, at);
    if (!record.ok) return record;
    const requested = new GroupAdmissionDcs(
      record.value,
      records,
      facts,
    ).requestJoin(at);
    if (!requested.ok) return requested;
    if (requested.value === 'unchanged') return ok({});
    uow.register(record.value, this.resolve.participants);
    return ok({});
  }

  /** Запись подавшего: есть — как есть, нет — новая по id пары человек + школа (В1). */
  private participantOf(
    userId: string,
    participant: GroupParticipantAr | undefined,
    at: number,
  ): Result<GroupParticipantAr, never> {
    return participant === undefined
      ? GroupParticipantAr.create(
          {
            uuid: GroupParticipantId.of(this.resolve.schoolId, userId),
            userId,
          },
          at,
        )
      : ok(participant);
  }
}
