import {
  GetGroupInviteUcDef,
  GroupBasesDqs,
  type GroupBasisFacts,
  type StreamModuleDef,
  type StudentAr,
} from '@u7-scl/domain/stream';
import { type Caller, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import type { StreamDeps, StreamUser } from '../../stream.module';
import { GroupParticipantId } from '../group-participant-id';

type Input = ParsedInputOf<typeof GetGroupInviteUcDef>;

/** Вызывающий: его записи студента и все факты оснований (П-8). */
type Loaded = {
  readonly records: readonly StudentAr[];
  readonly facts: GroupBasisFacts;
};

/**
 * Ссылка школы на группу студентов (В8, Р-14): основание у вызывающего есть —
 * ссылка порта школы, иначе пусто. Основания считает `GroupBasesDqs` по
 * записям самого вызывающего, его ролям и решению организатора о его заявке;
 * ничего не пишет.
 */
export class GetGroupInviteUc extends UseCaseFromDef<
  typeof GetGroupInviteUcDef,
  StreamDeps,
  Loaded,
  StreamUser
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(GetGroupInviteUcDef, deps, module);
  }

  protected async load(_: Input, caller: Caller<StreamUser>) {
    const userId = this.subject(caller).uuid;
    const [participant, records] = await Promise.all([
      this.resolve.participants.findById(
        GroupParticipantId.of(this.resolve.schoolId, userId),
      ),
      this.resolve.students.findByUser(userId),
    ]);
    const facts: GroupBasisFacts = {
      schoolRoles: this.resolve.school.rolesOf(userId),
      // Тем потоков нет до появления поля темы (Ф6): выпускник — основание.
      removedTopicStreamIds: new Set(),
      admittedByOrganizer: participant?.isAdmittedByOrganizer() === true,
    };
    return ok({ records, facts });
  }

  protected async execute(
    _: Input,
    { records, facts }: Loaded,
    __: UnitOfWork,
  ) {
    if (!new GroupBasesDqs(records, facts).hasBasis()) return ok({});
    const inviteUrl = this.resolve.school.groupInviteUrl();
    return ok(inviteUrl === undefined ? {} : { inviteUrl });
  }
}
