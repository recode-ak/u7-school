/** Запись пользователя `users/users.json` — поля, которые читает миграция. */
export type ReachUser = {
  readonly uuid: string;
  readonly directChannel?: string;
};

/** Запись лога операций — поля, по которым видно, что человек действовал сам. */
export type ReachOperation = {
  readonly at: number;
  readonly caller: { readonly kind: string; readonly subjectId?: string };
  readonly trace: {
    readonly cause: { readonly kind: string };
    readonly channel?: { readonly name: string };
  };
};

/** Данные для выбора: люди, лог операций и момент выкатки нового бота. */
export type ReachData = {
  readonly users: readonly ReachUser[];
  readonly operations: readonly ReachOperation[];
  /** Начало работы нового бота, мс (выкатка `0.21.0`). */
  readonly since: number;
};

/** Сводка для сухого прогона — разбиение: `total = reached + blocked + marked`. */
export type ReachCounts = {
  readonly total: number;
  /** Действовали в новом боте, признак не `blocked` — не трогаем. */
  readonly reached: number;
  /** Признак уже «написать не сможет». */
  readonly blocked: number;
  /** Получат признак «написать не сможет». */
  readonly marked: number;
};
