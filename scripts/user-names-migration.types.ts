/** Запись, которую миграция приведёт к «имени по умолчанию»; «станет» — всегда `USER_NAME_DEFAULT`. */
export type NameChange = {
  readonly uuid: string;
  readonly from: string;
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
  readonly failed: readonly {
    readonly uuid: string;
    readonly message: string;
  }[];
};

/** Ввод-вывод скрипта: подменяется в тестах. */
export interface MigrationIo {
  log(line: string): void;
  error(line: string): void;
  /** Вопрос оператору; `null` — ввода нет. */
  prompt(question: string): string | null;
}
