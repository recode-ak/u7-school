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
 * паузой под лимиты Telegram; 429 и сбои — ждёт и повторяет; серия отказов —
 * остановка с позицией для продолжения; кто заблокировал бота — пропуск и
 * счёт. Ничего не записывает.
 */
export class MovedBroadcast {
  static readonly RETRIES_EXHAUSTED = 'повторы исчерпаны';

  constructor(
    private readonly ports: MovedBroadcastPorts,
    private readonly pace: MovedBroadcastPace,
  ) {}

  /**
   * Рассылка по порядку с позиции `from` (с 1; позиции — по полному списку).
   * `failStreak` отказов подряд — остановка: сеть или Telegram лежат.
   */
  async run(
    recipients: readonly AudienceRecipient[],
    from = 1,
  ): Promise<BroadcastReport> {
    let sent = 0;
    let blocked = 0;
    let streak = 0;
    let stoppedAt: number | undefined;
    const reasons: Record<string, number> = {};
    for (let index = from - 1; index < recipients.length; index += 1) {
      const recipient = recipients[index];
      if (recipient === undefined) break;
      const outcome = await this.deliver(recipient.chatId);
      if (outcome.kind === 'failed') {
        reasons[outcome.reason] = (reasons[outcome.reason] ?? 0) + 1;
        streak += 1;
      } else {
        if (outcome.kind === 'sent') sent += 1;
        else blocked += 1;
        streak = 0;
      }
      this.ports.progress?.(index + 1, recipients.length);
      if (streak >= this.pace.failStreak) {
        stoppedAt = index + 2 - streak;
        break;
      }
      await this.ports.pause(this.pace.gapMs);
    }
    const failed = Object.values(reasons).reduce((sum, n) => sum + n, 0);
    return {
      sent,
      blocked,
      failed,
      reasons,
      ...(stoppedAt !== undefined ? { stoppedAt } : {}),
    };
  }

  /** Отправка с повторами (429, сбой сети, 5xx); итог — без `retry`. */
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
