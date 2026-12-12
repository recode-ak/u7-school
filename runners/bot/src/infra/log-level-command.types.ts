import type { Logger } from '@o-scl/assembly';

/** Состав `LogLevelCommand`: кому доступна команда и чей уровень она меняет. */
export type LogLevelCommandSpec = {
  /** Telegram id администраторов; остальным команда не отвечает. */
  readonly adminTelegramIds: readonly number[];
  readonly logger: Logger;
};
