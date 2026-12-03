import {
  ExcludeOutsiderUcDef,
  GroupBasesDqs,
  type GroupParticipantAr,
  GroupParticipantErrors,
  type GroupPersonFacts,
  type StreamModuleDef,
  type StudentAr,
} from '@u7-scl/domain/stream';
import { err, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';

type Input = ParsedInputOf<typeof ExcludeOutsiderUcDef>;

/** Запись участника (может не быть) и всё, по чему считаются его основания. */
type Loaded = {
  readonly participant: GroupParticipantAr | undefined;
  readonly records: readonly StudentAr[];
  readonly facts: GroupPersonFacts;
};

/**
 * Исключение постороннего (В4, П-8): записи и роли читаются по человеку
 * участника, а не вызывающего; основания считает `GroupBasesDqs`, состояние
 * меняет `GroupParticipantAr.exclude`. Запись грузится до Policy, чтобы отказ
 * права не раскрывал чужому, есть ли участник.
 */
export class ExcludeOutsiderUc extends UseCaseFromDef<
  typeof ExcludeOutsiderUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ExcludeOutsiderUcDef, deps, module);
  }

  protected async load({ participantId }: Input) {
    const participant = await this.resolve.participants.findById(participantId);
    const userId = participant?.personId();
    const records =
      userId === undefined
        ? []
        : await this.resolve.students.findByUser(userId);
    const facts: GroupPersonFacts = {
      schoolRoles:
        userId === undefined ? [] : this.resolve.school.rolesOf(userId),
      // Тем потоков нет до появления поля темы (Ф6): выпускник — основание.
      removedTopicStreamIds: new Set(),
    };
    return ok({ participant, records, facts });
  }

  protected async execute(
    { participantId }: Input,
    { participant, records, facts }: Loaded,
    uow: UnitOfWork,
  ) {
    if (participant === undefined) {
      return err(GroupParticipantErrors.NOT_FOUND.make({ participantId }));
    }
    const hasBasis = new GroupBasesDqs(records, {
      ...facts,
      admittedByOrganizer: participant.isAdmittedByOrganizer(),
    }).hasBasis();
    const excluded = participant.exclude(hasBasis, this.now());
    if (!excluded.ok) return excluded;
    uow.register(participant, this.resolve.participants);
    return ok({});
  }
}
