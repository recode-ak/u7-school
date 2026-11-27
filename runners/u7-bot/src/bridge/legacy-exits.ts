import type { ConversationExit, ConversationExits } from 'dmg-ui/chat-ui';
import { LEGACY_EXIT_CODES } from './bridge.const';
import type { Handoffs } from './handoffs';

/**
 * Приёмник выходов беседы в старый механизм — мост перехода. Известный
 * выход записывает передачу на экран старого и принимается; неизвестный или
 * с данными не по схеме выхода отклоняется — беседа откроет вход «в начало».
 * Узел бесед не зовёт.
 */
export class LegacyExits implements ConversationExits {
  constructor(private readonly handoffs: Handoffs) {}

  async accept(exit: ConversationExit): Promise<boolean> {
    const code = LEGACY_EXIT_CODES.get(exit.screen)?.get(exit.exit)?.(
      exit.data,
    );
    if (code === undefined) return false;
    this.handoffs.toLegacy(exit.peer, code);
    return true;
  }
}
