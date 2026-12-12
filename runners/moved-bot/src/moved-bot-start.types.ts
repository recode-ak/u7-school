/** Окружение процесса старого бота — переменные, которые он читает. */
export type MovedBotEnv = Readonly<Record<string, string | undefined>>;

/** Токены: `old` — старого бота (его слушаем), `next` — нового (берём username). */
export type MovedBotTokens = {
  readonly old: string;
  readonly next: string;
};
