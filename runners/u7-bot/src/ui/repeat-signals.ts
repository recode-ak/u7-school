import type { CommunitySignal, CommunitySignalKind } from 'dmg-ui/chat-ui';
import type { RepeatSignalsSpec } from './repeat-signals.types';

/**
 * Окно отсева повтора вступления или ухода, миллисекунды: без него аккаунт в
 * цикле «вошёл/вышел» шлёт менторам сообщение, а JSON-репозитории переписывают
 * живые данные на каждый вход.
 */
export const REPEAT_WINDOW_MS = 12 * 60 * 60 * 1000;

/** Сколько пар (вид, участник) помнит отсев; сверх — вытесняются старейшие. */
export const REPEAT_LIMIT = 1024;

/** Виды сигнала, у которых повтор — спам: вступление и уход участника. */
const REPEATED_KINDS: readonly CommunitySignalKind[] = ['joined', 'left'];

/**
 * Отсев повторов вступления и ухода участника: сигнал пары (вид, участник)
 * проходит не чаще раза в окно, прочие виды не отсеиваются вовсе. Память в
 * пределах `REPEAT_LIMIT` пар, старейшие вытесняются; часы внедряемые. Своего
 * лога у класса нет: отсев повтора — ожидаемое поведение.
 */
export class RepeatSignals {
  /** Пары (вид, участник) и время принятого сигнала; порядок вставки — от старых к новым. */
  private readonly seen = new Map<string, number>();
  private readonly windowMs: number;
  private readonly limit: number;
  private readonly now: () => number;

  constructor(spec: RepeatSignalsSpec = {}) {
    this.windowMs = spec.windowMs ?? REPEAT_WINDOW_MS;
    this.limit = spec.limit ?? REPEAT_LIMIT;
    this.now = spec.now ?? Date.now;
  }

  /** `true` — сигнал первый в окне и его надо принять; `false` — повтор в окне. */
  accept(signal: Pick<CommunitySignal, 'kind' | 'member'>): boolean {
    const { kind, member } = signal;
    if (!REPEATED_KINDS.includes(kind) || member === undefined) return true;
    const key = `${kind}:${member}`;
    const at = this.seen.get(key);
    const current = this.now();
    if (at !== undefined && current - at < this.windowMs) return false;
    this.seen.delete(key);
    this.seen.set(key, current);
    this.evict();
    return true;
  }

  /** Вытесняет старейшие пары, пока память не в пределах: ключи идут в порядке вставки. */
  private evict(): void {
    for (const oldest of this.seen.keys()) {
      if (this.seen.size <= this.limit) return;
      this.seen.delete(oldest);
    }
  }
}
