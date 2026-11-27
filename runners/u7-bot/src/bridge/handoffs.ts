import type { AddressJson } from 'dmg-ui';
import type { Handoff } from './bridge.types';

/**
 * Передачи моста перехода между механизмами. Механизм только записывает
 * передачу, исполняет её диспетчер после ветки апдейта — в том же слоте
 * общей очереди: так ни одна внутренняя очередь не ждёт другую. Живут в
 * памяти; новая запись для собеседника заменяет прежнюю.
 */
export class Handoffs {
  private readonly pending = new Map<string, Handoff>();

  /** `address` — экран беседы по адресу; без него — вход «в начало». */
  toOpenSchool(peer: string, address?: AddressJson): void {
    this.pending.set(
      peer,
      address === undefined
        ? { to: 'openSchool' }
        : { to: 'openSchool', address },
    );
  }

  toLegacy(peer: string, code: string): void {
    this.pending.set(peer, { to: 'legacy', code });
  }

  /** Передача собеседника; после чтения снимается. */
  take(peer: string): Handoff | undefined {
    const handoff = this.pending.get(peer);
    this.pending.delete(peer);
    return handoff;
  }
}
