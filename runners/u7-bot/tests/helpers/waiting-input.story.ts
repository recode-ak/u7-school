import type { U7BotActor } from '../../src/core/u7-bot-app-meta';
import { U7BotController } from '../../src/core/u7-bot-controller';
import { U7BotUiStory } from '../../src/core/u7-bot-ui-story';
import type { MenuButton } from '../../src/core/u7-menu';
import type {
  BotSession,
  DialogResponse,
  MessageUpdate,
} from '../../src/legacy-ui';
import { md } from '../../src/shared/markdown';

/** Кнопка входа в тестовую сторис (главное меню). */
export const WAITING_INPUT_BUTTON = '🧪 Ожидание ввода';

/** Экран, на котором сторис держит текстовый ввод. */
export const WAITING_INPUT_SCREEN = '🧪 Тестовое ожидание ввода';

/**
 * Тестовая сторис «диалог ждёт текстовый ввод» — предмет тестов про
 * уведомление и чужой активный флоу. Продовый код ею не пользуется: держать
 * это поведение на живом мастере или анкете значило бы ломать их тесты при
 * любой правке сценария.
 */
export class WaitingInputStory extends U7BotUiStory {
  readonly name = 'input';

  override async handleCallback(
    action: string,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<DialogResponse> {
    if (action === 'start') {
      return this.ask(md`${WAITING_INPUT_SCREEN}\n\nНапиши ответ в чат\\.`, {
        probe: true,
      });
    }
    return this.unknownCommand(action, actor, session);
  }

  override async handleMessage(
    _update: MessageUpdate,
    _actor: U7BotActor,
    _session: BotSession,
  ): Promise<DialogResponse> {
    return this.screen(md`${WAITING_INPUT_SCREEN}: принято`);
  }

  override async menuButtons(_actor: U7BotActor): Promise<MenuButton[]> {
    return [
      {
        kind: 'callback',
        text: WAITING_INPUT_BUTTON,
        action: this.cb('start'),
        priority: 90,
      },
    ];
  }
}

/** Контроллер тестовой сторис: стенду нужен контроллер, не только стори. */
export class WaitingInputController extends U7BotController {
  readonly name = 'waiting-input';

  protected override readonly stories = [new WaitingInputStory()];
}
