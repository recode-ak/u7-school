import type { UserRepo } from '@u7-scl/be-user';

/** Запись, которую миграция изменит: `to` — имя без знаков, если оно пригодно, иначе `USER_NAME_DEFAULT`. */
export type NameChange = {
  readonly uuid: string;
  readonly from: string;
  readonly to: string;
  readonly reason: string;
};

/** Пригодное имя, которое чистка изменила бы; запись не меняется, перечисляется для решения оператора. */
export type CleanableName = {
  readonly uuid: string;
  readonly name: string;
  readonly cleaned: string;
};

/** Что миграция сделает: только чтение, ничего не записано. */
export type NamePlan = {
  readonly total: number;
  readonly changes: readonly NameChange[];
  readonly kept: { readonly given: number; readonly suitable: number };
  readonly cleanable: readonly CleanableName[];
};

/** Итог применения плана. */
export type NameMigrationResult = {
  readonly written: number;
  /** Записи, переставшие подлежать изменению между планом и применением. */
  readonly stale: number;
  readonly failed: readonly FailedName[];
};

/** Ввод-вывод скрипта: подменяется в тестах. */
export interface MigrationIo {
  log(line: string): void;
  error(line: string): void;
  /** Вопрос оператору; `null` — ввода нет. */
  prompt(question: string): string | null;
}

/** Запись, которую не удалось сохранить. */
export type FailedName = {
  readonly uuid: string;
  readonly message: string;
};

/** Порт репозитория, нужный миграции. */
export type MigrationRepo = Pick<UserRepo, 'findAll' | 'findById' | 'save'>;

/** Класс записи по правилам миграции. */
export type Verdict =
  | { readonly kind: 'given' }
  | { readonly kind: 'change'; readonly to: string; readonly reason: string }
  | { readonly kind: 'suitable'; readonly cleaned: string };
