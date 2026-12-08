/**
 * agent-trails — тропинки агентов по транскриптам Claude Code: сколько вызовов и
 * токенов уходит на обход графа (чтение `docs/state`, `graph.json`, `grep` по id)
 * и на запросы (`dmg-core show|impact|who-calls`). Только чтение, на диск не пишет.
 *
 *   bun run trails --worktree <путь копии> [--since YYYY-MM-DD] [--until YYYY-MM-DD]
 *                  [--session <префикс ≥ 4>] [--graph <graph.json>] [--json]
 *   bun run trails --dir <каталог проекта> …   (повторяемый)
 *   `--root <каталог>` заменяет `~/.claude/projects` (для тестов).
 *
 * Код выхода: 0 — отчёт выведен (в том числе «нет ходов»), 2 — ошибка ввода.
 */
import { stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { TrailsArgs } from './agent-trails.types.ts';
import { CallClassifier } from './call-classifier.ts';
import { GraphIdSet } from './graph-id-set.ts';
import { TrailReport } from './trail-report.ts';
import { TrailSummary } from './trail-summary.ts';
import { TranscriptReader } from './transcript-reader.ts';

const USAGE =
  'Использование: bun run trails (--worktree <путь> | --dir <каталог>)… [--root <каталог>] ' +
  '[--since YYYY-MM-DD] [--until YYYY-MM-DD] [--session <префикс>] [--graph <файл>] [--json]';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MIN_SESSION = 4;
const VALUE_FLAGS = [
  '--dir',
  '--worktree',
  '--root',
  '--since',
  '--until',
  '--session',
  '--graph',
];

/** Ошибка ввода CLI — код выхода 2. */
class UsageError extends Error {}

/** Обвязка CLI: разбор аргументов, проверка входов, сборка отчёта. */
class TrailsCli {
  /** Аргументы → отчёт в виде строки; ошибка ввода — `UsageError`. */
  async run(argv: readonly string[]): Promise<string> {
    const args = this.parse(argv);
    const dirs = [
      ...args.dirs,
      ...args.worktrees.map((w) => join(args.root, this.slugOf(w))),
    ];
    for (const dir of dirs) await this.requireDir(dir);
    const ids = await this.loadGraph(args.graph);
    const files = await new TranscriptReader({
      ...(args.since === undefined ? {} : { since: args.since }),
      ...(args.until === undefined ? {} : { until: args.until }),
      ...(args.session === undefined ? {} : { session: args.session }),
    }).read(dirs);
    const summary = new TrailSummary(new CallClassifier(ids)).summarize(files);
    const report = new TrailReport(summary);
    return args.json ? report.json() : report.text();
  }

  private parse(argv: readonly string[]): TrailsArgs {
    const args: TrailsArgs = {
      dirs: [],
      worktrees: [],
      root: join(homedir(), '.claude', 'projects'),
      graph: join(import.meta.dir, '..', '.dmg', 'graph.json'),
      json: false,
    };
    for (let i = 0; i < argv.length; i++) {
      const flag = argv[i] ?? '';
      if (flag === '--json') {
        args.json = true;
        continue;
      }
      if (!VALUE_FLAGS.includes(flag)) {
        throw new UsageError(`неизвестный аргумент ${flag}`);
      }
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) {
        throw new UsageError(`${flag}: не указано значение`);
      }
      if (flag === '--dir') args.dirs.push(value);
      else if (flag === '--worktree') args.worktrees.push(value);
      else if (flag === '--root') args.root = value;
      else if (flag === '--since') args.since = this.parseDate(flag, value);
      else if (flag === '--until') args.until = this.parseDate(flag, value);
      else if (flag === '--graph') args.graph = value;
      else if (value.length < MIN_SESSION) {
        throw new UsageError(
          `--session: префикс не короче ${MIN_SESSION} знаков`,
        );
      } else args.session = value;
    }
    if (args.dirs.length + args.worktrees.length === 0) {
      throw new UsageError('нужен --dir или --worktree');
    }
    if (
      args.since !== undefined &&
      args.until !== undefined &&
      args.since > args.until
    ) {
      throw new UsageError('--since позже --until');
    }
    return args;
  }

  private parseDate(flag: string, value: string): string {
    const ms = Date.parse(`${value}T00:00:00Z`);
    const valid =
      DATE.test(value) &&
      !Number.isNaN(ms) &&
      new Date(ms).toISOString().slice(0, 10) === value;
    if (!valid) {
      throw new UsageError(
        `${flag}: нужна дата YYYY-MM-DD, получено «${value}»`,
      );
    }
    return value;
  }

  /** Путь копии → slug каталога проекта Claude Code: `/` и `.` → `-`. */
  private slugOf(worktree: string): string {
    return worktree.replace(/[/.]/g, '-');
  }

  private async requireDir(path: string): Promise<void> {
    const info = await stat(path).catch(() => undefined);
    if (!info?.isDirectory()) throw new UsageError(`нет каталога ${path}`);
  }

  private async loadGraph(path: string): Promise<GraphIdSet> {
    try {
      return await GraphIdSet.fromFile(path);
    } catch {
      throw new UsageError(`не читается граф ${path}`);
    }
  }
}

if (import.meta.main) {
  try {
    console.log(await new TrailsCli().run(process.argv.slice(2)));
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    console.error(`agent-trails: ${e.message}\n${USAGE}`);
    process.exit(2);
  }
}
