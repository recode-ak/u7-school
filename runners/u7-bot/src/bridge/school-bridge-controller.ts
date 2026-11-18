import type { U7BotActor } from '@u7-scl/bot/u7-bot-app-meta';
import { U7BotController } from '@u7-scl/bot/u7-bot-controller';
import type { U7BotUiStory } from '@u7-scl/bot/u7-bot-ui-story';
import type { MenuButton } from '@u7-scl/bot/u7-menu';
import type { DialogResponse, MessengerEventReaction } from '@u7-scl/core/ui';
import { SCHOOL_BRIDGE, SCHOOL_BRIDGE_MENU_BUTTON } from './bridge.const';
import type { Handoffs } from './handoffs';

/**
 * Контроллер `school` старого механизма на время моста перехода: вход в
 * школу ведёт в беседу. Любой код `school:*` (и кнопки прежних сессий)
 * делегируется на якорь — переход меняет путь и сдвигает штамп даже при
 * прежнем пути, а ответ без экрана гасит прежний экран маркером нажатого.
 * На якоре записывается передача «в беседу». Сторис нет — `/help` общий.
 */
export class SchoolBridgeController extends U7BotController {
  readonly name = SCHOOL_BRIDGE.controller;

  protected override readonly stories: U7BotUiStory[] = [];

  constructor(private readonly handoffs: Handoffs) {
    super();
  }

  override async menuButtons(): Promise<MenuButton[]> {
    return [SCHOOL_BRIDGE_MENU_BUTTON];
  }

  override async handleCallback(
    data: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    if (!data.startsWith(`${SCHOOL_BRIDGE.story}:`)) {
      return { delegate: { path: SCHOOL_BRIDGE.code } };
    }
    this.handoffs.toOpenSchool(String(actor.user.view().telegramId));
    return {};
  }

  /** Группа сообщества — следующему контроллеру цепочки. */
  override async handleMessengerEvent(): Promise<MessengerEventReaction> {
    return 'pass';
  }
}
