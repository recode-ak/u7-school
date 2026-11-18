import { UserCaller } from 'dmg-core';
import { Trace } from 'dmg-core/app';
import type { PeopleCallers } from './telegram-people.types';

/** Личность и собеседник беседы: telegramId отправителя ↔ uuid человека. */
export class TelegramPeople {
  constructor(
    private readonly callers: PeopleCallers,
    private readonly channel: string,
  ) {}

  /** uuid человека по telegramId отправителя; гость или нецифровой или не безопасное целое — `undefined`. */
  async uuidOf(sender: string): Promise<string | undefined> {
    if (!/^\d+$/.test(sender)) return undefined;
    const telegramId = Number(sender);
    if (!Number.isSafeInteger(telegramId)) return undefined;
    const caller = await this.callers.resolveByTelegramId(
      telegramId,
      this.trace(),
    );
    return caller instanceof UserCaller ? caller.user.uuid : undefined;
  }

  /** Личный чат человека (его telegramId строкой); неизвестный — `undefined`. */
  async peerOf(uuid: string): Promise<string | undefined> {
    const caller = await this.callers.resolve(uuid, this.trace());
    return caller instanceof UserCaller
      ? String(caller.user.view().telegramId)
      : undefined;
  }

  private trace(): Trace {
    return Trace.fromRequest({
      requestId: crypto.randomUUID(),
      channel: { name: this.channel },
    });
  }
}
