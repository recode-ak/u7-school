import type { U7BotActor } from '../core/u7-bot-app-meta';
import { U7BotController } from '../core/u7-bot-controller';
import type { U7BotUiStory } from '../core/u7-bot-ui-story';
import type { MenuButton } from '../core/u7-menu';
import type {
  BotSession,
  CommandReaction,
  CommandUpdate,
  DialogResponse,
} from '../legacy-ui';
import { md } from '../shared/markdown';
import { SCHOOL_BRIDGE, SCHOOL_BRIDGE_MENU_BUTTON } from './bridge.const';
import type { Handoffs } from './handoffs';

/**
 * Контроллер `school` старого механизма на время моста перехода: вход в
 * школу ведёт в беседу. Любой код `school:*` (и кнопки прежних сессий)
 * делегируется на якорь — переход меняет путь и сдвигает штамп даже при
 * прежнем пути, а ответ без экрана гасит прежний экран маркером нажатого.
 * На якоре записывается передача «в беседу»; якорь `hold` — только занимает
 * путь старой сессии (человек вошёл в беседу мимо моста). Команда `/link`
 * на экране старого отвечает без ссылки: ссылки выдаёт беседа. Сторис нет —
 * `/help` общий.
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
    if (`${SCHOOL_BRIDGE.controller}:${data}` !== SCHOOL_BRIDGE.hold) {
      this.handoffs.toOpenSchool(String(actor.user.view().telegramId));
    }
    return {};
  }

  override async handleCommand(
    update: CommandUpdate,
    actor: U7BotActor,
    session: BotSession,
  ): Promise<CommandReaction> {
    if (update.command !== 'link') {
      return super.handleCommand(update, actor, session);
    }
    return {
      reaction: 'stop',
      response: {
        notify: {
          text: md`🔗 Ссылку можно получить только на экранах школы и курсов\\.`,
        },
      },
    };
  }
}
