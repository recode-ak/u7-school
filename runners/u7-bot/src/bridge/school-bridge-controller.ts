import { OpenSchoolUiSetDef, SchoolHubScreenDef } from '@u7-scl/ui';
import { AddressCodec } from 'dmg-ui';
import type { U7BotActor } from '../core/u7-bot-app-meta';
import { U7BotController } from '../core/u7-bot-controller';
import type { U7BotUiStory } from '../core/u7-bot-ui-story';
import type {
  BotSession,
  CommandReaction,
  CommandUpdate,
  DialogResponse,
} from '../legacy-ui';
import { md } from '../shared/markdown';
import { SCHOOL_BRIDGE_ANCHOR } from './bridge.codes';
import { SCHOOL_BRIDGE } from './bridge.const';
import type { Handoffs } from './handoffs';

/**
 * Контроллер `school` старого механизма на время моста: любой код `school:*`
 * ведёт на якорь, на якоре — передача «в беседу» (`open` — хаб школы, `menu` —
 * меню беседы); якорь `hold` только занимает путь старой сессии. `/link` на
 * экране старого — без ссылки. Сторис нет.
 * @see runners/u7-bot/src/bridge/school-bridge-controller.test.ts
 */
export class SchoolBridgeController extends U7BotController {
  readonly name = SCHOOL_BRIDGE.controller;

  protected override readonly stories: U7BotUiStory[] = [];

  private readonly codec = new AddressCodec(OpenSchoolUiSetDef);

  /** Адрес хаба школы: `school` в беседе открывает его, а не вход приложения. */
  private readonly hub = this.codec.encode(SchoolHubScreenDef.at({}));

  constructor(private readonly handoffs: Handoffs) {
    super();
  }

  override async handleCallback(
    data: string,
    actor: U7BotActor,
  ): Promise<DialogResponse> {
    if (!data.startsWith(`${SCHOOL_BRIDGE.story}:`)) {
      return { delegate: { path: SCHOOL_BRIDGE.code } };
    }
    const code = `${SCHOOL_BRIDGE.controller}:${data}`;
    const peer = String(actor.user.view().telegramId);
    if (code === SCHOOL_BRIDGE_ANCHOR.menu) {
      this.handoffs.toOpenSchool(peer);
    } else if (code !== SCHOOL_BRIDGE.hold) {
      this.handoffs.toOpenSchool(peer, this.hub);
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
          text: md`🔗 Ссылку можно получить только на экранах школы, потоков, учёбы, курсов и отзывов\\.`,
        },
      },
    };
  }
}
