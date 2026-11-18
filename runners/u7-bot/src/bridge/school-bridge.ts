import { ConsoleLogger } from '@u7-scl/core/shared';
import type { Bot } from 'grammy';
import type { BotContext } from '../context';
import { LegacyBotRoutes } from '../infra/legacy-bot-routes';
import { BotDispatcher } from './bot-dispatcher';
import type {
  SchoolBridgeDispatcherSpec,
  SchoolBridgeInstallSpec,
} from './bridge.types';
import { Handoffs } from './handoffs';
import { LegacyExits } from './legacy-exits';
import { SchoolBridgeController } from './school-bridge-controller';

/**
 * Сборка моста перехода для школы: мост-контроллер `school` старого
 * механизма, приёмник выходов беседы и диспетчер — над одними передачами.
 * Порядок сборки бота: мост → `createUiApp` с `controller` → `BotTransport`
 * → `OpenSchoolBot` с `exits` → `dispatcher` → `bot.use` раньше маршрутов
 * старого механизма.
 */
export class SchoolBridge {
  private readonly handoffs = new Handoffs();

  readonly controller = new SchoolBridgeController(this.handoffs);

  readonly exits = new LegacyExits(this.handoffs);

  dispatcher(spec: SchoolBridgeDispatcherSpec): BotDispatcher {
    return new BotDispatcher({ ...spec, handoffs: this.handoffs });
  }

  /**
   * Ставит мост в бота: диспетчер — раньше маршрутов старого механизма,
   * иначе апдейт беседы достался бы им. Единственная точка установки.
   */
  install(bot: Bot<BotContext>, spec: SchoolBridgeInstallSpec): BotDispatcher {
    const {
      legacy,
      openSchool,
      communityChat,
      logger,
      routesLogger,
      devPanel,
    } = spec;
    const dispatcher = this.dispatcher({
      legacy,
      openSchool,
      communityChat,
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
