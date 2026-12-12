import type {
  AudienceRecipient,
  BroadcastReport,
  MovedBroadcastPace,
  MovedBroadcastPorts,
  SendOutcome,
} from './moved-broadcast.types';

/**
 * Рассылка «бот переехал» старым ботом (D-DEBT-38): новый бот первым писать
 * не может, поэтому всех, кто писал старому, оповещает он. По одному, с
 * паузой под лимиты Telegram; 429 — ждёт `retry_after` и повторяет; кто
 * заблокировал бота — пропуск и счёт. Ничего не записывает.
 */
export class MovedBroadcast {
  static readonly RETRIES_EXHAUSTED = '429 повторы исчерпаны';

  constructor(
    private readonly ports: MovedBroadcastPorts,
    private readonly pace: MovedBroadcastPace,
  ) {}

  async run(
    recipients: readonly AudienceRecipient[],
  ): Promise<BroadcastReport> {
    let sent = 0;
    let blocked = 0;
    const reasons: Record<string, number> = {};
    for (const [index, recipient] of recipients.entries()) {
      const outcome = await this.deliver(recipient.chatId);
      if (outcome.kind === 'sent') sent += 1;
      else if (outcome.kind === 'blocked') blocked += 1;
      else reasons[outcome.reason] = (reasons[outcome.reason] ?? 0) + 1;
      this.ports.progress?.(index + 1, recipients.length);
      await this.ports.pause(this.pace.gapMs);
    }
    const failed = Object.values(reasons).reduce((sum, n) => sum + n, 0);
    return { sent, blocked, failed, reasons };
  }

  /** Отправка с повторами на 429; итог — без `retry`. */
  private async deliver(
    chatId: number,
  ): Promise<Exclude<SendOutcome, { kind: 'retry' }>> {
    for (let attempt = 0; attempt <= this.pace.retries; attempt += 1) {
      const outcome = await this.ports.sender.send(chatId);
      if (outcome.kind !== 'retry') return outcome;
      if (attempt < this.pace.retries) {
        await this.ports.pause(outcome.after * 1000);
      }
    }
    return { kind: 'failed', reason: MovedBroadcast.RETRIES_EXHAUSTED };
  }
}
