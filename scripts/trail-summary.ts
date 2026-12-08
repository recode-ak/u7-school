import type {
  AgentStats,
  ByClass,
  FileStats,
  SessionStats,
  ToolCall,
  TrailSummaryData,
  TranscriptFile,
} from './agent-trails.types.ts';
import type { CallClassifier } from './call-classifier.ts';

const MAX_SAMPLES = 3;

/**
 * Сводка тропинок: токены вызовов по Р-2 брифа Ф5 (output хода с вызовом +
 * input и cache_creation следующего хода файла, поровну между вызовами хода;
 * cache_read не считается), агрегаты по файлу, сессии (с субагентами) и итогу.
 * @see trail-summary.test.ts
 */
export class TrailSummary {
  private static readonly PLAIN: ('запрос' | 'прочее')[] = ['запрос', 'прочее'];
  private static readonly SAMPLED: ('обход' | 'запрос')[] = ['обход', 'запрос'];

  constructor(private readonly classifier: CallClassifier) {}

  summarize(files: readonly TranscriptFile[]): TrailSummaryData {
    const bySession = new Map<string, TranscriptFile[]>();
    for (const file of files) {
      bySession.set(file.sessionId, [
        ...(bySession.get(file.sessionId) ?? []),
        file,
      ]);
    }
    const sessions = [...bySession].map(([sessionId, group]) =>
      this.session(sessionId, group),
    );
    sessions.sort((a, b) =>
      (a.total.firstTimestamp ?? '').localeCompare(
        b.total.firstTimestamp ?? '',
      ),
    );
    return {
      sessions,
      total: TrailSummary.merge(sessions.map((s) => s.total)),
      skipped: files.reduce((sum, f) => sum + f.skipped, 0),
    };
  }

  private session(
    sessionId: string,
    group: readonly TranscriptFile[],
  ): SessionStats {
    const own = TrailSummary.merge(
      group.filter((f) => f.agentId === undefined).map((f) => this.stats(f)),
    );
    const agents: AgentStats[] = [];
    for (const file of group) {
      if (file.agentId === undefined) continue;
      agents.push({
        agentId: file.agentId,
        ...(file.label === undefined ? {} : { label: file.label }),
        ...this.stats(file),
      });
    }
    return {
      sessionId,
      own,
      agents,
      total: TrailSummary.merge([own, ...agents]),
    };
  }

  private stats(file: TranscriptFile): FileStats {
    const stats = TrailSummary.empty();
    const { turns } = file;
    turns.forEach((turn, index) => {
      const next = turns[index + 1];
      stats.turns++;
      stats.newTokens +=
        turn.usage.input + turn.usage.cacheCreation + turn.usage.output;
      stats.firstTimestamp ??= turn.timestamp;
      stats.lastTimestamp = turn.timestamp;
      if (turn.calls.length === 0) return;
      const nextInput = next ? next.usage.input + next.usage.cacheCreation : 0;
      const share = (turn.usage.output + nextInput) / turn.calls.length;
      for (const call of turn.calls) this.count(stats, call, share);
    });
    return stats;
  }

  private count(stats: FileStats, call: ToolCall, tokens: number): void {
    const cls = this.classifier.classify(call);
    stats.calls++;
    stats.byClass[cls.kind].calls++;
    stats.byClass[cls.kind].tokens += tokens;
    if (cls.kind === 'обход') stats.byClass.обход.via[cls.via]++;
    if (cls.kind !== 'прочее' && stats.samples[cls.kind].length < MAX_SAMPLES) {
      stats.samples[cls.kind].push(TrailSummary.sample(call));
    }
  }

  /** Текст образца: команда Bash, путь Read, шаблон и путь Grep/Glob. */
  private static sample(call: ToolCall): string {
    const str = (key: string) => {
      const value = call.input[key];
      return typeof value === 'string' ? value : '';
    };
    if (call.name === 'Bash') return str('command');
    if (call.name === 'Read') return `Read ${str('file_path')}`;
    return `${call.name} ${str('pattern')} ${str('path') || str('glob')}`.trim();
  }

  private static empty(): FileStats {
    const byClass: ByClass = {
      обход: { calls: 0, tokens: 0, via: { state: 0, graph: 0, id: 0 } },
      запрос: { calls: 0, tokens: 0 },
      прочее: { calls: 0, tokens: 0 },
    };
    return {
      turns: 0,
      calls: 0,
      newTokens: 0,
      firstTimestamp: undefined,
      lastTimestamp: undefined,
      byClass,
      samples: { обход: [], запрос: [] },
    };
  }

  private static merge(parts: readonly FileStats[]): FileStats {
    const sum = TrailSummary.empty();
    for (const p of parts) {
      sum.turns += p.turns;
      sum.calls += p.calls;
      sum.newTokens += p.newTokens;
      if (
        p.firstTimestamp !== undefined &&
        (sum.firstTimestamp === undefined ||
          p.firstTimestamp < sum.firstTimestamp)
      ) {
        sum.firstTimestamp = p.firstTimestamp;
      }
      if (
        p.lastTimestamp !== undefined &&
        (sum.lastTimestamp === undefined || p.lastTimestamp > sum.lastTimestamp)
      ) {
        sum.lastTimestamp = p.lastTimestamp;
      }
      sum.byClass.обход.calls += p.byClass.обход.calls;
      sum.byClass.обход.tokens += p.byClass.обход.tokens;
      sum.byClass.обход.via.state += p.byClass.обход.via.state;
      sum.byClass.обход.via.graph += p.byClass.обход.via.graph;
      sum.byClass.обход.via.id += p.byClass.обход.via.id;
      for (const kind of TrailSummary.PLAIN) {
        sum.byClass[kind].calls += p.byClass[kind].calls;
        sum.byClass[kind].tokens += p.byClass[kind].tokens;
      }
      for (const kind of TrailSummary.SAMPLED) {
        sum.samples[kind].push(...p.samples[kind]);
        sum.samples[kind].length = Math.min(
          sum.samples[kind].length,
          MAX_SAMPLES,
        );
      }
    }
    return sum;
  }
}
