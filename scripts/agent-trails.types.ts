/** Типы скрипта тропинок (`agent-trails.ts`): ходы транскриптов, классы вызовов, сводка. */

/** Вызов инструмента (`tool_use`). */
export type ToolCall = {
  id: string;
  name: string;
  input: Record<string, unknown>;
};

/** Токены хода; `cacheRead` в учёте не участвует. */
export type TokenUsage = {
  input: number;
  cacheCreation: number;
  cacheRead: number;
  output: number;
};

/** Ход ассистента: строки одного `message.id`, склеенные в одну запись. */
export type Turn = {
  id: string;
  timestamp: string;
  usage: TokenUsage;
  calls: ToolCall[];
};

/** Разобранный файл транскрипта. */
export type ParsedTranscript = {
  sessionId: string;
  agentId?: string;
  turns: Turn[];
  /** Битые строки JSON. */
  skipped: number;
};

/** Файл с диска: плюс метка субагента из meta. */
export type TranscriptFile = ParsedTranscript & { label?: string };

/** Период и сессия; даты `YYYY-MM-DD` включительно, UTC. */
export type ReaderOptions = {
  since?: string;
  until?: string;
  session?: string;
};

export type ObservedVia = 'state' | 'graph' | 'id';

/** Класс вызова. */
export type CallClass =
  | { kind: 'обход'; via: ObservedVia }
  | { kind: 'запрос' }
  | { kind: 'прочее' };

export type ClassTokens = { calls: number; tokens: number };

export type ByClass = {
  обход: ClassTokens & { via: Record<ObservedVia, number> };
  запрос: ClassTokens;
  прочее: ClassTokens;
};

/** Образцы команд — по классам обход и запрос. */
export type Samples = { обход: string[]; запрос: string[] };

/** Итоги файла (или суммы по файлам). */
export type FileStats = {
  turns: number;
  calls: number;
  /** Σ (input + cache_creation + output) по ходам. */
  newTokens: number;
  firstTimestamp: string | undefined;
  lastTimestamp: string | undefined;
  byClass: ByClass;
  samples: Samples;
};

export type AgentStats = FileStats & { agentId: string; label?: string };

export type SessionStats = {
  sessionId: string;
  own: FileStats;
  agents: AgentStats[];
  /** Сессия вместе с субагентами. */
  total: FileStats;
};

export type TrailSummaryData = {
  sessions: SessionStats[];
  total: FileStats;
  skipped: number;
};

/** Разобранные аргументы CLI. */
export type TrailsArgs = {
  dirs: string[];
  worktrees: string[];
  root: string;
  graph: string;
  since?: string;
  until?: string;
  session?: string;
  json: boolean;
};
