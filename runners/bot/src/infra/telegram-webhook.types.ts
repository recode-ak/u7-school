import type { Logger } from 'dmg-core/app';
import type { Api } from 'grammy';

export type TelegramWebhookSpec = {
  /** Публичный адрес, который Telegram получит в `setWebhook`. */
  readonly url: string;
  /** Путь на локальном сервере, по которому принимается POST. */
  readonly path: string;
  /** Секрет вебхука (`secret_token`). */
  readonly secret: string;
  readonly logger: Logger;
};

/** Часть Bot API grammy, нужная для регистрации вебхука. */
export type WebhookApi = Pick<Api, 'setWebhook'>;
