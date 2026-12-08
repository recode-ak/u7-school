import type {
  FileStats,
  SessionStats,
  TrailSummaryData,
} from './agent-trails.types.ts';

const SAMPLE_WIDTH = 100;
const ASSUMPTIONS =
  'Допущения: токены вызова = output хода + input и cache_creation следующего хода файла, ' +
  'у последнего вызова файла входной вклад 0; результат в кэше дальше не учитывается; ' +
  'thinking хода — на вызовы хода; параллельные вызовы — поровну; cache_read не считается; ' +
  'у последнего хода в периоде входной вклад следующего хода вне периода не учтён; ' +
  'это оценка для сравнения «до/после», не счёт к оплате; образцы команд — из транскриптов, ' +
  'только для терминала; пропущено битых строк (skipped): ';

/**
 * Вывод сводки тропинок: текст по сессиям с вложенными субагентами и JSON
 * одной строкой. Образцы команд обрезаются, переводы строк заменяются пробелом.
 * @see trail-report.test.ts
 */
export class TrailReport {
  constructor(private readonly summary: TrailSummaryData) {}

  text(): string {
    const { sessions, total, skipped } = this.summary;
    if (total.turns === 0) {
      return `нет ходов в периоде\n${ASSUMPTIONS}${skipped}`;
    }
    const lines: string[] = [];
    for (const session of sessions) lines.push(...this.session(session));
    lines.push(
      `Итого: сессий ${sessions.length}, ${TrailReport.head(total)}`,
      ...TrailReport.classes(total, '  '),
      ...TrailReport.samples(total, '  '),
      `новых токенов (input + cache_creation + output): ${Math.round(total.newTokens)}`,
      `${ASSUMPTIONS}${skipped}`,
    );
    return lines.join('\n');
  }

  json(): string {
    return JSON.stringify(this.summary);
  }

  private session(session: SessionStats): string[] {
    const lines = [
      `сессия ${session.sessionId.slice(0, 8)} · ${TrailReport.range(session.total)} · ${TrailReport.head(session.total)}`,
      ...TrailReport.classes(session.own, '  '),
      ...TrailReport.samples(session.own, '  '),
    ];
    for (const agent of session.agents) {
      const label = agent.label === undefined ? '' : ` ${agent.label}`;
      lines.push(
        `  субагент ${agent.agentId.slice(0, 8)}${label} · ${TrailReport.head(agent)}`,
        ...TrailReport.classes(agent, '    '),
        ...TrailReport.samples(agent, '    '),
      );
    }
    return lines;
  }

  private static head(stats: FileStats): string {
    return `ходов ${stats.turns}, вызовов ${stats.calls}, новых токенов ${Math.round(stats.newTokens)}`;
  }

  private static range(stats: FileStats): string {
    const first = stats.firstTimestamp ?? '';
    const last = stats.lastTimestamp ?? '';
    return `${first.slice(0, 16).replace('T', ' ')} – ${last.slice(0, 16).replace('T', ' ')}`;
  }

  private static classes(stats: FileStats, pad: string): string[] {
    const { обход, запрос, прочее } = stats.byClass;
    const via = `state ${обход.via.state}, graph ${обход.via.graph}, id ${обход.via.id}`;
    const tokens = (n: number) => Math.round(n);
    return [
      `${pad}обход (${via}): ${обход.calls}, ${tokens(обход.tokens)} токенов · ` +
        `запрос: ${запрос.calls}, ${tokens(запрос.tokens)} токенов · ` +
        `прочее: ${прочее.calls}, ${tokens(прочее.tokens)} токенов`,
    ];
  }

  private static samples(stats: FileStats, pad: string): string[] {
    const line = (label: string, sample: string) =>
      `${pad}  ${label}: ${TrailReport.clip(sample)}`;
    return [
      ...stats.samples.обход.map((s) => line('обход', s)),
      ...stats.samples.запрос.map((s) => line('запрос', s)),
    ];
  }

  private static clip(sample: string): string {
    return sample.replace(/\s*\n\s*/g, ' ').slice(0, SAMPLE_WIDTH);
  }
}
