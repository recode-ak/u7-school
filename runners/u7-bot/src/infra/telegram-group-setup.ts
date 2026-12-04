import type { GroupSetupProblem } from '@u7-scl/domain/stream/contract';
import { err, ok, type Result } from 'dmg-core';
import type { StudentGroupApi } from './telegram-group-setup.types';

/**
 * Адаптер порта настроек группы студентов на Bot API: `getChat` группы →
 * проблемы настройки. Темы потоков живут только в форуме, а новичок видит
 * прошлые сообщения темы, только если история для новых участников открыта;
 * Bot API этих настроек не меняет — что включить, называет уведомление
 * организаторам. Сбой — `unavailable`: текст ошибки (в нём бывает адрес Bot
 * API с токеном) не выходит из адаптера.
 */
export class TelegramGroupSetup {
  constructor(
    private readonly api: StudentGroupApi,
    private readonly groupId: number,
  ) {}

  /** Проблемы настройки группы; форма — порт `GroupSetupPort` сборки. */
  async problems(): Promise<
    Result<readonly GroupSetupProblem[], { readonly reason: 'unavailable' }>
  > {
    try {
      const group = await this.api.getChat(this.groupId);
      const problems: GroupSetupProblem[] = [];
      if (group.is_forum !== true) problems.push('notForum');
      if (group.has_visible_history !== true) problems.push('hiddenHistory');
      return ok(problems);
    } catch {
      return err({ reason: 'unavailable' });
    }
  }
}
