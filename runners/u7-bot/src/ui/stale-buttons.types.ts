import type { ServerContext } from 'dmg-ui/server';
import type { BotApi } from 'dmg-ui/tg-bot';

/** Состав `StaleButtons`: порт Bot API для ответа на нажатие и лог. */
export type StaleButtonsSpec = {
  readonly api: Pick<BotApi, 'answerCallbackQuery'>;
  readonly logger: ServerContext['logger'];
};
