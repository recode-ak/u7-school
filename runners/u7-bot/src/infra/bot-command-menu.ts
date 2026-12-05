import type { Logger } from 'dmg-core/app';
import type {
  CommandMenuApi,
  MenuCommand,
  MenuScope,
} from './bot-command-menu.types';

/** Команды старого механизма в общем меню; служебные (`/persona`, `/log_level`) — не здесь. */
const BOT_COMMANDS: readonly MenuCommand[] = [
  { command: 'start', description: 'Главное меню' },
  { command: 'study', description: 'Моя учёба' },
  { command: 'help', description: 'Справка' },
  { command: 'cancel', description: 'Отменить ввод' },
  { command: 'link', description: 'Ссылка на этот экран' },
];

const DEFAULT_SCOPE: MenuScope = { scope: { type: 'default' } };
const PRIVATE_SCOPE: MenuScope = { scope: { type: 'all_private_chats' } };

/**
 * Меню команд бота при старте: снимает прежние списки областей «по умолчанию»
 * и «личные чаты» (там остаются команды пробных запусков на том же токене) и
 * ставит список бота для личных чатов. На время моста перехода команды держит
 * старый механизм, поэтому меню публикует раннер, а не `TelegramMenu` пакета. Сбой не прерывает старт:
 * в лог — только имя ошибки (в тексте бывает адрес Bot API с токеном).
 */
export class BotCommandMenu {
  constructor(
    private readonly api: CommandMenuApi,
    private readonly logger: Logger,
  ) {}

  async publish(): Promise<void> {
    try {
      await this.api.deleteMyCommands(DEFAULT_SCOPE);
      await this.api.deleteMyCommands(PRIVATE_SCOPE);
      await this.api.setMyCommands(BOT_COMMANDS, PRIVATE_SCOPE);
    } catch (error) {
      this.logger.warn('main', 'меню команд не обновлено', {
        name: error instanceof Error ? error.name : typeof error,
      });
    }
  }
}
