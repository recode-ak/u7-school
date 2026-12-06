import type { ModuleOutcome } from '@u7-scl/domain/stream/contract';

/** Положение записи студента: зачислен и не начал, учится, итог поставлен, ушёл. */
export type OutcomeState = 'enrolled' | 'studying' | 'completed' | 'left';

/** Положение записи и, когда итог поставлен, он сам. */
export type OutcomeStanding = {
  readonly state: OutcomeState;
  readonly current?: ModuleOutcome;
};

/** От чего зависит, что на экране «Итог» можно нажать. */
export type OutcomeAccess = {
  readonly canManage: boolean;
  readonly state: OutcomeState;
};

/** Какую группу действий экрана проверяют: итог (любой из трёх) или снятие. */
export type OutcomeAction = 'outcome' | 'abandon';
