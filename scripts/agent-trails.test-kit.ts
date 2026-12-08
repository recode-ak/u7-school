import { mkdir, mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';

// Построители синтетических транскриптов Claude Code для тестов agent-trails.
// Реальные транскрипты не используются: все строки собираются здесь.

import type { ToolCall } from './agent-trails.types.ts';

export type UsageInit = {
  input?: number;
  cacheCreation?: number;
  cacheRead?: number;
  output?: number;
};

export type Block = Record<string, unknown>;

export type TurnInit = {
  /** `message.id`; не задан — строки без id. */
  id?: string;
  timestamp?: string;
  sessionId?: string;
  /** Не задан — строка сессии (`agentId: null`, `isSidechain: false`). */
  agentId?: string;
  usage?: UsageInit;
  /** Каждый блок — отдельная строка, как в настоящем транскрипте. */
  blocks: Block[];
};

export const DEFAULT_SESSION = 'sess0001-aaaa-bbbb';
export const DEFAULT_TS = '2026-12-01T10:00:00.000Z';

export function toolUse(
  name: string,
  input: Record<string, unknown>,
  id = `toolu_${name}_${Math.random().toString(36).slice(2, 8)}`,
): Block {
  return { type: 'tool_use', id, name, input };
}

/** Вызов для классификатора (не блок транскрипта). */
export function call(name: string, input: Record<string, unknown>): ToolCall {
  return { id: `toolu_${name}`, name, input };
}

export const bashCall = (command: string): ToolCall =>
  call('Bash', { command });

export const bash = (command: string): Block => toolUse('Bash', { command });
export const textBlock = (text = 'ответ'): Block => ({ type: 'text', text });
export const thinkingBlock = (): Block => ({
  type: 'thinking',
  thinking: 'рассуждение',
});

/** Строки одного хода: по одной на блок, `usage` у всех одинаков. */
export function turnRows(init: TurnInit): Block[] {
  const usage = {
    input_tokens: init.usage?.input ?? 0,
    cache_creation_input_tokens: init.usage?.cacheCreation ?? 0,
    cache_read_input_tokens: init.usage?.cacheRead ?? 0,
    output_tokens: init.usage?.output ?? 0,
  };
  return init.blocks.map((block) => ({
    type: 'assistant',
    timestamp: init.timestamp ?? DEFAULT_TS,
    sessionId: init.sessionId ?? DEFAULT_SESSION,
    cwd: '/work/copy',
    isSidechain: init.agentId !== undefined,
    agentId: init.agentId ?? null,
    message: {
      ...(init.id === undefined ? {} : { id: init.id }),
      model: 'claude-test',
      stop_reason: null,
      usage,
      content: [block],
    },
  }));
}

/** Текст JSONL из ходов (строки — по блокам). */
export function transcript(turns: TurnInit[]): string {
  return jsonl(turns.flatMap(turnRows));
}

export function jsonl(rows: unknown[]): string {
  return `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`;
}

/** Временное дерево `<root>/<slug>/…` в формате `~/.claude/projects`. */
export class TrailTree {
  private constructor(readonly root: string) {}

  static async create(): Promise<TrailTree> {
    return new TrailTree(await mkdtemp(join(tmpdir(), 'u7-agent-trails-')));
  }

  /** Каталог проекта: `<root>/<slug>`. */
  projectDir(slug: string): string {
    return join(this.root, slug);
  }

  async addSession(slug: string, sid: string, text: string): Promise<void> {
    await this.put(join(this.projectDir(slug), `${sid}.jsonl`), text);
  }

  /** Субагент; `meta`: объект → JSON, строка → как есть (для битого meta), нет — без файла. */
  async addAgent(
    slug: string,
    sid: string,
    agentId: string,
    text: string,
    meta?: Record<string, unknown> | string,
  ): Promise<void> {
    const dir = join(this.projectDir(slug), sid, 'subagents');
    await this.put(join(dir, `agent-${agentId}.jsonl`), text);
    if (meta !== undefined) {
      const raw = typeof meta === 'string' ? meta : JSON.stringify(meta);
      await this.put(join(dir, `agent-${agentId}.meta.json`), raw);
    }
  }

  /** Маленький `graph.json` со словарём id; возвращает путь. */
  async writeGraph(ids: string[], name = 'graph.json'): Promise<string> {
    const path = join(this.root, name);
    const nodes = ids.map((id) => ({ id, kind: 'module', label: id }));
    await this.put(path, JSON.stringify({ format: 1, nodes, edges: [] }));
    return path;
  }

  /** Все файлы дерева с размерами: для проверки «ничего не пишет». */
  async snapshot(): Promise<string[]> {
    const entries = await readdir(this.root, {
      recursive: true,
      withFileTypes: true,
    });
    const lines: string[] = [];
    for (const entry of entries) {
      const full = join(entry.parentPath, entry.name);
      const info = await stat(full);
      const kind = entry.isDirectory() ? 'd' : `f${info.size}`;
      lines.push(`${relative(this.root, full)} ${kind}`);
    }
    return lines.sort();
  }

  remove(): Promise<void> {
    return rm(this.root, { recursive: true, force: true });
  }

  private async put(path: string, text: string): Promise<void> {
    await mkdir(dirname(path), { recursive: true });
    await Bun.write(path, text);
  }
}
