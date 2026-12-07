import type { U7BotActor } from '../../core/u7-bot-app-meta';
import { U7BotController } from '../../core/u7-bot-controller';
import type { MenuButton } from '../../core/u7-menu';
import type { BotSession, DialogResponse } from '../../legacy-ui';
import { md } from '../../shared/markdown';

/**
 * Контроллер уровня приложения для системных сценариев:
 * - кнопка «❓ Помощь» (menuButtons);
 * - callback'и стори.
 *
 * Меню и общий help собирает U7BotUiApp (menuButtons — декларативные
 * данные); welcome/main-help-тексты — там же.
 */
export class AppController extends U7BotController {
  readonly name = 'app';

  /**
   * @param _schoolGroupUrl — не используется; оставлен ради прежних вызовов (ссылка на сообщество — в хабе школы на dmg-ui)
   * @param _adminTelegramIds — не используется; оставлен ради прежних вызовов (плумбинг до удаления контроллера)
   */
  constructor(_schoolGroupUrl?: string, _adminTelegramIds?: number[]) {
    super();
  }

  // ── Главное меню (декларативные кнопки) ──

  override async menuButtons(_actor: U7BotActor): Promise<MenuButton[]> {
    return [
      {
        kind: 'callback',
        text: '❓ Помощь',
        action: this.cb('help'),
        priority: 100,
      },
    ];
  }

  // ── Callback (стори-роутинг) ──

  override async handleCallback(
    data: string,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    // Делегируем в stories контроллера по префиксу имени сторис
    for (const story of this.stories) {
      const prefix = `${story.name}:`;
      if (data.startsWith(prefix)) {
        const raw = data.slice(prefix.length);
        return story.handleCallback(raw, actor, session);
      }
    }

    return { screen: { text: md`⚠️ Неизвестная команда` } };
  }
}
