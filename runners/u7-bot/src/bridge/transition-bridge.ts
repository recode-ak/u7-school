import { ConsoleLogger } from '@u7-scl/assembly';
import type { BotApi } from 'dmg-ui/tg-bot';
import type { Bot } from 'grammy';
import type { BotContext } from '../context';
import { LegacyBotRoutes } from '../infra/legacy-bot-routes';
import { BotDispatcher } from './bot-dispatcher';
import type {
  TransitionBridgeDispatcherSpec,
  TransitionBridgeInstallSpec,
} from './bridge.types';
import { ChatWrites } from './chat-writes';
import { CourseBridgeController } from './course-bridge-controller';
import { Handoffs } from './handoffs';
import { LearningBridgeController } from './learning-bridge-controller';
import { LegacyExits } from './legacy-exits';
import { MentorBridgeController } from './mentor-bridge-controller';
import { PeerReviewBridgeController } from './peer-review-bridge-controller';
import { SchoolBridgeController } from './school-bridge-controller';
import { StreamBridgeController } from './stream-bridge-controller';

/**
 * Сборка моста перехода: мост-контроллеры `school`, `course`, `peer-review`,
 * `stream`, `learning` и `mentor` старого механизма, приёмник выходов беседы и
 * диспетчер — над одними передачами.
 * Порядок сборки бота: мост → `createUiApp` с мост-контроллерами → `BotTransport`
 * → `OpenSchoolBot` с `exits` и `api: bridge.botApi(…)` → `dispatcher` → `bot.use` раньше маршрутов
 * старого механизма.
 */
export class TransitionBridge {
  private readonly handoffs = new Handoffs();

  readonly schoolController = new SchoolBridgeController(this.handoffs);

  readonly courseController = new CourseBridgeController(this.handoffs);

  readonly peerReviewController = new PeerReviewBridgeController(this.handoffs);

  readonly streamController = new StreamBridgeController(this.handoffs);

  readonly learningController = new LearningBridgeController(this.handoffs);

  readonly mentorController = new MentorBridgeController(this.handoffs);

  readonly exits = new LegacyExits(this.handoffs);

  private readonly writes = new ChatWrites();

  /**
   * Порт Bot API для `OpenSchoolBot`: отмечает записи беседы в чаты
   * собеседников. В dev — снаружи обёртки подмены, чтобы видеть `chat_id`
   * собеседника до подмены на dev-чат.
   */
  botApi(api: BotApi): BotApi {
    return this.writes.wrap(api);
  }

  dispatcher(spec: TransitionBridgeDispatcherSpec): BotDispatcher {
    return new BotDispatcher({
      ...spec,
      handoffs: this.handoffs,
      writes: this.writes,
    });
  }

  /**
   * Ставит мост в бота: диспетчер — раньше маршрутов старого механизма,
   * иначе апдейт беседы достался бы им. Единственная точка установки.
   */
  install(
    bot: Bot<BotContext>,
    spec: TransitionBridgeInstallSpec,
  ): BotDispatcher {
    const {
      legacy,
      openSchool,
      communityChat,
      studentChat,
      logger,
      routesLogger,
      devPanel,
    } = spec;
    const dispatcher = this.dispatcher({
      legacy,
      openSchool,
      communityChat,
      studentChat,
      logger,
      ...(devPanel
        ? { substitute: (u: unknown) => devPanel.substitute(u) }
        : {}),
    });
    bot.use((ctx, next) => dispatcher.receive(ctx.update, next));
    new LegacyBotRoutes({
      transport: legacy,
      logger: routesLogger ?? new ConsoleLogger(),
      ...(devPanel ? { devPanel } : {}),
    }).install(bot);
    return dispatcher;
  }
}
