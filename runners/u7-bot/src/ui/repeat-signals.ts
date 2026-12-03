import type { CommunitySignal, CommunitySignalKind } from 'dmg-ui/chat-ui';
import type { RepeatSignalsSpec } from './repeat-signals.types';

/**
 * Окно отсева повтора ухода, миллисекунды: без него один и тот же апдейт (или
 * его повтор подряд) переписывает живые данные на каждый приём.
 */
export const REPEAT_WINDOW_MS = 12 * 60 * 60 * 1000;

/** Сколько участников помнит отсев; сверх — вытесняются старейшие. */
export const REPEAT_LIMIT = 1024;

/** Вид сигнала, у которого повтор подряд — спам: только уход участника. */
const REPEATED_KINDS: readonly CommunitySignalKind[] = ['left'];

/**
 * Отсев повторов ухода участника: сигнал повторяет предыдущий принятый сигнал
 * того же участника, если вид тот же (`left`) и окно не прошло; смена вида
 * («вышел» → «вошёл» → «вышел») — новый факт, он проходит. Вступление не
 * отсеивается никогда: домен идемпотентен, а эхо исключения (ban + unban)
 * пакет глушит — последним видом у исключённого остаётся `joined`, и без
 * пропуска повторного вступления человек снова в группе, но не в списке
 * «Участники без основания». Прочие виды не отсеиваются. Память в пределах
 * `REPEAT_LIMIT` участников, старейшие вытесняются; часы внедряемые. Своего
 * лога у класса нет: отсев повтора — ожидаемое поведение.
 */
export class RepeatSignals {
  /** Участник → вид и время принятого сигнала; порядок вставки — от старых к новым. */
  private readonly seen = new Map<
    string,
    { readonly kind: CommunitySignalKind; readonly at: number }
  >();
  private readonly windowMs: number;
  private readonly limit: number;
  private readonly now: () => number;

  constructor(spec: RepeatSignalsSpec = {}) {
    this.windowMs = spec.windowMs ?? REPEAT_WINDOW_MS;
    this.limit = spec.limit ?? REPEAT_LIMIT;
    this.now = spec.now ?? Date.now;
  }

  /** `true` — сигнал надо принять; `false` — повтор ухода того же участника в окне. */
  accept(signal: Pick<CommunitySignal, 'kind' | 'member'>): boolean {
    const { kind, member } = signal;
    if (member === undefined) return true;
    const last = this.seen.get(member);
    const current = this.now();
    if (
      REPEATED_KINDS.includes(kind) &&
      last !== undefined &&
      last.kind === kind &&
      current - last.at < this.windowMs
    ) {
      return false;
    }
    this.seen.delete(member);
    this.seen.set(member, { kind, at: current });
    this.evict();
    return true;
  }

  /** Вытесняет старейших участников, пока память не в пределах: ключи идут в порядке вставки. */
  private evict(): void {
    for (const oldest of this.seen.keys()) {
      if (this.seen.size <= this.limit) return;
      this.seen.delete(oldest);
    }
  }
}
