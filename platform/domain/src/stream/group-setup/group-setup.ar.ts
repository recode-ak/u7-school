import {
  Aggregate,
  AggregateDef,
  ok,
  type Result,
  type Timestamp,
} from 'dmg-core';
import { GroupSetupEvents } from './group-setup.events';
import { GroupSetupState } from './group-setup.state';
import type {
  CreateGroupSetup,
  GroupSetupOutcome,
  GroupSetupProblem,
} from './group-setup.types';

export const GroupSetupArDef = AggregateDef.define({
  name: 'group-setup',
  label: 'Настройка группы студентов',
  description:
    'Итог последней проверки настроек группы студентов: темы и история для новых участников. Одна запись на школу, ведёт её Job проверки.',
  state: GroupSetupState,
  events: GroupSetupEvents,
  errors: {},
});

/**
 * Агрегат настройки группы студентов: итог проверки, которую Job делает через
 * порт бота. Каждая проверка с проблемами публикует `problemsFound` —
 * напоминание организаторам, пока группу не поправят; без проблем — только
 * запись итога. Часы — параметр `at` (DOM-14).
 *
 * @see group-setup.ar.test.ts
 */
export class GroupSetupAr extends Aggregate<typeof GroupSetupArDef> {
  private constructor(state: GroupSetupState) {
    super(GroupSetupArDef, state);
  }

  /** Новая запись: проверки не было, проблем нет. `uuid` — из входа (ARC-02). */
  static create(
    { uuid }: CreateGroupSetup,
    at: Timestamp,
  ): Result<GroupSetupAr, never> {
    return ok(
      new GroupSetupAr({ ...GroupSetupAr.newState(uuid, at), problems: [] }),
    );
  }

  /** Восстановление из хранилища — запись разобрана `GroupSetupArDef.state`. */
  static restore(snapshot: GroupSetupState): GroupSetupAr {
    return new GroupSetupAr(snapshot);
  }

  /** Итог проверки `at`: записан всегда, с проблемами — событие `problemsFound`. */
  check(
    problems: readonly GroupSetupProblem[],
    at: Timestamp,
  ): Result<GroupSetupOutcome, never> {
    return this.change(at, (draft, emit) => {
      draft.problems = [...problems];
      draft.checkedAt = at;
      if (problems.length === 0) return ok('fine');
      emit(
        GroupSetupEvents.problemsFound.make({
          setupId: this.uuid,
          problems: [...problems],
        }),
      );
      return ok('problems');
    });
  }
}
