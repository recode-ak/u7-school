import { err } from 'dmg-core';
import type { GroupSetupPort } from './group-setup.types';

/**
 * Держатель порта настроек группы: сборка создаёт его до адаптера бота, Job
 * получает порт сразу, адаптер привязывается позже. До привязки — `unavailable`:
 * сборка без бота (скрипты, тесты) группу не проверяет. Второй `bind` — дефект
 * сборки: исключение.
 */
export class GroupSetupSlot implements GroupSetupPort {
  private port: GroupSetupPort | undefined;

  /** Привязать адаптер; повторная привязка — дефект сборки. */
  bind(port: GroupSetupPort): void {
    if (this.port !== undefined) {
      throw new Error('GroupSetupSlot: адаптер уже привязан');
    }
    this.port = port;
  }

  problems(): ReturnType<GroupSetupPort['problems']> {
    return this.port === undefined
      ? Promise.resolve(err({ reason: 'unavailable' }))
      : this.port.problems();
  }
}
