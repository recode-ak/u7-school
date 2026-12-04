import type { Logger } from 'dmg-core/app';
import type { StudentGroupApi } from './student-group-check.types';

/**
 * Проверка группы студентов при старте. Темы потоков живут только в форуме, а
 * новичок видит прошлые сообщения темы (приветствие, объявления ментора),
 * только если история для новых участников открыта. Bot API этих настроек не
 * меняет — бот называет в логе, что включить. Сбой не прерывает старт: в лог —
 * только имя ошибки (в тексте бывает адрес Bot API с токеном).
 */
export class StudentGroupCheck {
  constructor(
    private readonly api: StudentGroupApi,
    private readonly logger: Logger,
  ) {}

  async run(groupId: number): Promise<void> {
    try {
      const group = await this.api.getChat(groupId);
      if (group.is_forum !== true) {
        this.logger.warn(
          'main',
          'группа студентов не форум — темы потоков не создадутся; включи «Темы» в настройках группы',
        );
      }
      if (group.has_visible_history !== true) {
        this.logger.warn(
          'main',
          'группа студентов: история скрыта от новых участников — новичок не увидит приветствие и прошлые сообщения темы; включи «История чата для новых участников: видна» в настройках группы',
        );
      }
    } catch (error) {
      this.logger.warn('main', 'группа студентов не проверена', {
        name: error instanceof Error ? error.name : typeof error,
      });
    }
  }
}
