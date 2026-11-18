import { createHash, timingSafeEqual } from 'node:crypto';
import { TELEGRAM_ALLOWED_UPDATES } from 'dmg-ui/tg-bot';
import { StartGuard } from './start-guard';
import type { TelegramWebhookSpec, WebhookApi } from './telegram-webhook.types';

/**
 * Вебхук Telegram: регистрация адреса с секретом и проверка секрета на входе.
 * Тело запроса разбирает только приёмник, и только после проверки.
 */
export class TelegramWebhook {
  private static readonly HEADER = 'X-Telegram-Bot-Api-Secret-Token';

  private readonly secretDigest: Buffer;

  constructor(private readonly spec: TelegramWebhookSpec) {
    if (spec.secret === '') throw new Error('секрет вебхука не задан');
    this.secretDigest = TelegramWebhook.digest(spec.secret);
  }

  /** Регистрирует адрес у Telegram: с секретом и списком апдейтов пакета. */
  async install(api: WebhookApi): Promise<void> {
    await new StartGuard(this.spec.logger).run('setWebhook', () =>
      api.setWebhook(this.spec.url, {
        secret_token: this.spec.secret,
        allowed_updates: [...TELEGRAM_ALLOWED_UPDATES],
      }),
    );
  }

  /** Чужой путь и не POST — 404; нет или неверен секрет — 401; иначе ответ приёмника. */
  async fetch(
    req: Request,
    receive: (req: Request) => Promise<Response>,
  ): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (req.method !== 'POST' || pathname !== this.spec.path) {
      return new Response('Not Found', { status: 404 });
    }
    const sent = req.headers.get(TelegramWebhook.HEADER);
    if (sent === null) return this.refuse('missing');
    // Хеши одной длины: время сравнения не зависит ни от содержимого, ни от длины.
    if (!timingSafeEqual(TelegramWebhook.digest(sent), this.secretDigest)) {
      return this.refuse('mismatch');
    }
    return receive(req);
  }

  private refuse(reason: 'missing' | 'mismatch'): Response {
    this.spec.logger.info('webhook', 'запрос вебхука отклонён', { reason });
    return new Response(null, { status: 401 });
  }

  private static digest(value: string): Buffer {
    return createHash('sha256').update(value).digest();
  }
}
