import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type {
  ParsedTranscript,
  ReaderOptions,
  ToolCall,
  TranscriptFile,
  Turn,
} from './agent-trails.types.ts';

const AGENT_FILE = /^agent-(.+)\.jsonl$/;

/**
 * Читатель транскриптов Claude Code: каталоги проектов → файлы сессий и
 * субагентов → ходы (строки одного `message.id` склеены, период применён).
 * Неизвестные типы строк пропускает молча, битые считает в `skipped`.
 * @see transcript-reader.test.ts
 */
export class TranscriptReader {
  private readonly sinceMs: number | undefined;
  private readonly untilMs: number | undefined;

  constructor(private readonly options: ReaderOptions = {}) {
    const { since, until } = options;
    this.sinceMs =
      since === undefined ? undefined : Date.parse(`${since}T00:00:00.000Z`);
    this.untilMs =
      until === undefined ? undefined : Date.parse(`${until}T23:59:59.999Z`);
  }

  /** Текст JSONL → ходы файла за период; диск не нужен. */
  parse(text: string): ParsedTranscript {
    const turns = new Map<string, Turn>();
    let skipped = 0;
    let sessionId = '';
    let agentId: string | undefined;
    let anonymous = 0;
    for (const line of text.split('\n')) {
      if (line.trim() === '') continue;
      const row = TranscriptReader.parseLine(line);
      if (row === undefined) {
        skipped++;
        continue;
      }
      if (row.type !== 'assistant') continue;
      const message = TranscriptReader.object(row.message);
      if (message === undefined) {
        skipped++;
        continue;
      }
      if (sessionId === '' && typeof row.sessionId === 'string') {
        sessionId = row.sessionId;
      }
      if (agentId === undefined && typeof row.agentId === 'string') {
        agentId = row.agentId;
      }
      const id =
        typeof message.id === 'string' ? message.id : `#${anonymous++}`;
      const turn = turns.get(id) ?? TranscriptReader.newTurn(id, row, message);
      turn.calls.push(...TranscriptReader.callsOf(message));
      turns.set(id, turn);
    }
    const inPeriod = [...turns.values()].filter((t) =>
      this.inPeriod(t.timestamp),
    );
    return {
      sessionId,
      ...(agentId === undefined ? {} : { agentId }),
      turns: inPeriod,
      skipped,
    };
  }

  /** Каталоги `<root>/<slug>` → файлы сессий и субагентов с ходами в периоде. */
  async read(dirs: readonly string[]): Promise<TranscriptFile[]> {
    const files: TranscriptFile[] = [];
    for (const dir of dirs) {
      const entries = await readdir(dir, { withFileTypes: true });
      for (const entry of entries.sort((a, b) =>
        a.name.localeCompare(b.name),
      )) {
        if (entry.isFile() && entry.name.endsWith('.jsonl')) {
          files.push(await this.load(join(dir, entry.name)));
        } else if (entry.isDirectory()) {
          files.push(...(await this.loadAgents(join(dir, entry.name))));
        }
      }
    }
    const prefix = this.options.session;
    return files.filter(
      (f) =>
        f.turns.length > 0 &&
        (prefix === undefined || f.sessionId.startsWith(prefix)),
    );
  }

  private async loadAgents(sessionDir: string): Promise<TranscriptFile[]> {
    const dir = join(sessionDir, 'subagents');
    let names: string[];
    try {
      names = await readdir(dir);
    } catch {
      return [];
    }
    const files: TranscriptFile[] = [];
    for (const name of names.sort()) {
      const match = AGENT_FILE.exec(name);
      const agentId = match?.[1];
      if (agentId === undefined) continue;
      const file = await this.load(join(dir, name));
      const label = await TranscriptReader.labelOf(
        join(dir, `agent-${agentId}.meta.json`),
      );
      files.push({
        ...file,
        agentId: file.agentId ?? agentId,
        ...(label === undefined ? {} : { label }),
      });
    }
    return files;
  }

  private async load(path: string): Promise<TranscriptFile> {
    return this.parse(await Bun.file(path).text());
  }

  /** `description` из meta; нет файла или битый — без метки. */
  private static async labelOf(path: string): Promise<string | undefined> {
    try {
      const meta = TranscriptReader.object(
        JSON.parse(await Bun.file(path).text()),
      );
      return typeof meta?.description === 'string'
        ? meta.description
        : undefined;
    } catch {
      return undefined;
    }
  }

  private inPeriod(timestamp: string): boolean {
    if (this.sinceMs === undefined && this.untilMs === undefined) return true;
    const ms = Date.parse(timestamp);
    if (Number.isNaN(ms)) return false;
    return (
      (this.sinceMs === undefined || ms >= this.sinceMs) &&
      (this.untilMs === undefined || ms <= this.untilMs)
    );
  }

  private static parseLine(line: string): Record<string, unknown> | undefined {
    try {
      return TranscriptReader.object(JSON.parse(line));
    } catch {
      return undefined;
    }
  }

  private static newTurn(
    id: string,
    row: Record<string, unknown>,
    message: Record<string, unknown>,
  ): Turn {
    const usage = TranscriptReader.object(message.usage);
    const num = (key: string) => {
      const value = usage?.[key];
      return typeof value === 'number' ? value : 0;
    };
    return {
      id,
      timestamp: typeof row.timestamp === 'string' ? row.timestamp : '',
      usage: {
        input: num('input_tokens'),
        cacheCreation: num('cache_creation_input_tokens'),
        cacheRead: num('cache_read_input_tokens'),
        output: num('output_tokens'),
      },
      calls: [],
    };
  }

  private static callsOf(message: Record<string, unknown>): ToolCall[] {
    const content = message.content;
    if (!Array.isArray(content)) return [];
    const calls: ToolCall[] = [];
    for (const item of content) {
      const block = TranscriptReader.object(item);
      if (block?.type !== 'tool_use' || typeof block.name !== 'string')
        continue;
      calls.push({
        id: typeof block.id === 'string' ? block.id : '',
        name: block.name,
        input: TranscriptReader.object(block.input) ?? {},
      });
    }
    return calls;
  }

  private static object(value: unknown): Record<string, unknown> | undefined {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      return undefined;
    }
    return Object.fromEntries(Object.entries(value));
  }
}
