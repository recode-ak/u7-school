import {
  type GroupBasisFacts,
  GroupExclusionsDqs,
  type GroupParticipantAr,
  ListGroupExclusionsUcDef,
  type StreamModuleDef,
  type StudentAr,
} from '@u7-scl/domain/stream';
import { type Identified, ok } from 'dmg-core';
import {
  type ParsedInputOf,
  type UnitOfWork,
  UseCaseFromDef,
} from 'dmg-core/app';
import { GroupParticipantId } from '../../group-participant/group-participant-id';
import type { StreamDeps } from '../../stream.module';

type Input = ParsedInputOf<typeof ListGroupExclusionsUcDef>;
type Loaded = {
  readonly left: StudentAr | undefined;
  readonly userRecords: readonly StudentAr[];
  readonly participant: GroupParticipantAr | undefined;
  readonly facts: GroupBasisFacts;
};

/**
 * Кого исключить из группы студентов (D-UI-59): query без субъекта сам читает
 * текущее состояние — запись из события и все записи её пользователя, роли
 * школы — портом `school` по пользователю записи (роль школы — основание
 * остаться, Р-10), запись участника группы — по id человека (решение
 * организатора о принятой заявке — тоже основание, П-8). Решает
 * `GroupExclusionsDqs`. Записи нет — пустой ответ, не ошибка.
 */
export class ListGroupExclusionsUc extends UseCaseFromDef<
  typeof ListGroupExclusionsUcDef,
  StreamDeps,
  Loaded,
  Identified
> {
  constructor(deps: StreamDeps, module: typeof StreamModuleDef) {
    super(ListGroupExclusionsUcDef, deps, module);
  }

  protected async load({ studentId }: Input) {
    const left = await this.resolve.students.findById(studentId);
    const userId = left?.view().userId;
    const userRecords =
      userId === undefined
        ? []
        : await this.resolve.students.findByUser(userId);
    const schoolRoles =
      userId === undefined ? [] : this.resolve.school.rolesOf(userId);
    const participant =
      userId === undefined
        ? undefined
        : await this.resolve.participants.findById(
            GroupParticipantId.of(userId),
          );
    const facts: GroupBasisFacts = {
      schoolRoles,
      // Тем потоков нет до появления поля темы (Ф6): выпускник — основание.
      removedTopicStreamIds: new Set(),
      admittedByOrganizer: participant?.isAdmittedByOrganizer() === true,
    };
    return ok({ left, userRecords, participant, facts });
  }

  protected async execute(
    _: Input,
    { left, userRecords, facts }: Loaded,
    __: UnitOfWork,
  ) {
    return ok(new GroupExclusionsDqs(left, userRecords, facts).exclusions());
  }
}
