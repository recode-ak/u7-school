import type { Logger } from 'dmg-core/app';
import type { CommandMenuApi, MenuScope } from './bot-command-menu.types';

const DEFAULT_SCOPE: MenuScope = { scope: { type: 'default' } };

/**
 * Снимает список команд области «по умолчанию»: там остаются команды пробных
 * запусков на том же токене. Список для личных чатов публикует
 * `OpenSchoolBot.publishMenu`; область личных чатов здесь не снимается —
 * сбой публикации после снятия оставил бы бота без меню. Сбой не прерывает
 * старт: в лог — только имя ошибки (в тексте бывает адрес Bot API с токеном).
 */
export class BotCommandMenu {
  constructor(
    private readonly api: CommandMenuApi,
    private readonly logger: Logger,
  ) {}

  async clear(): Promise<void> {
    try {
      await this.api.deleteMyCommands(DEFAULT_SCOPE);
    } catch (error) {
      this.logger.warn('main', 'меню команд не обновлено', {
        name: error instanceof Error ? error.name : typeof error,
      });
    }
  }
}
