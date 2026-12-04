import type { GroupSetupProblem } from '@u7-scl/domain/stream';
import type { Result } from 'dmg-core';

/** Порт не ответил: мессенджер недоступен или порт ещё не привязан. */
export type GroupSetupFailure = { readonly reason: 'unavailable' };

/**
 * Порт настроек группы студентов: что поправить в группе (не форум, история
 * скрыта). Telegram и текущую группу знает адаптер бота; прикладной слой —
 * только этот порт.
 */
export type GroupSetupPort = {
  /** Проблемы настройки группы; пусто — всё в порядке. */
  problems(): Promise<Result<readonly GroupSetupProblem[], GroupSetupFailure>>;
};
