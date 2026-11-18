import { BotDispatcher } from './bot-dispatcher';
import type { SchoolBridgeDispatcherSpec } from './bridge.types';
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
}
