import {
  BotController,
  type DialogCache,
  type ProactiveSender,
} from '../legacy-ui';
import { APP_CODES } from '../shared/app-codes';
import type { U7BotActor, U7BotUiAppResolve } from './u7-bot-app-meta';
import type { U7BotUiStory } from './u7-bot-ui-story';

/**
 * Специализированный контроллер для U7 Telegram-бота.
 *
 * Закрывает дженерики `U7BotActor`, `U7BotUiAppResolve`; в pipe команд — дефолт ядра
 * (свои стори с агрегацией).
 */
export abstract class U7BotController extends BotController<
  U7BotActor,
  U7BotUiAppResolve
> {
  declare protected readonly stories: U7BotUiStory[];

  /** Кнопка выхода на экранах ошибок: «⬅️ Меню» (системный код приложения). */
  protected override errorExitRows(): { text: string; code: string }[][] {
    return [[{ text: '⬅️ Меню', code: APP_CODES.mainMenu }]];
  }

  protected resolve!: U7BotUiAppResolve;

  override init(
    resolve: U7BotUiAppResolve,
    proactiveSender?: ProactiveSender,
    dialogCache?: DialogCache,
  ): void {
    this.resolve = resolve;
    super.init(resolve, proactiveSender, dialogCache);
  }
}
