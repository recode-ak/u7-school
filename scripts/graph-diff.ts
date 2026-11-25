/**
 * graph-diff — сравнение графа (`graph.json`, выход `dmg-core graph`) с базой.
 * Сравниваются множество ID узлов и множество рёбер по ключу (kind, from, to);
 * версии, props, label, description, provider, visible и kind узла — нет.
 * `--without <kind>` (повторяемый) снимает рёбра вида из обоих графов.
 *
 *   bun run scripts/graph-diff.ts <база.json> <новый.json> [--without <kind>]…
 *
 * Код выхода: 0 — графы равны (сводка), 1 — различия, 2 — ошибка использования.
 */

/** Граф — только читаемые поля. */
export type Graph = {
  nodes: readonly { id: string }[];
  edges: readonly { kind: string; from: string; to: string }[];
};

export type GraphDiffOptions = { without?: readonly string[] };

/** Различие двух множеств: что ушло из базы и что пришло в новом. */
export type SetDiff = { removed: string[]; added: string[] };

/** Различие двух графов по ID узлов и ключам рёбер. */
export class GraphDiff {
  private constructor(
    readonly nodes: SetDiff,
    readonly edges: SetDiff,
    /** Число узлов и рёбер базы (после снятия видов) — для сводки. */
    readonly size: { nodes: number; edges: number },
  ) {}

  static of(
    base: Graph,
    next: Graph,
    options: GraphDiffOptions = {},
  ): GraphDiff {
    const without = new Set(options.without ?? []);
    const nodeIds = (g: Graph) => new Set(g.nodes.map((n) => n.id));
    const edgeKeys = (g: Graph) =>
      new Set(
        g.edges
          .filter((e) => !without.has(e.kind))
          .map((e) => `${e.kind} ${e.from} → ${e.to}`),
      );
    const baseNodes = nodeIds(base);
    const baseEdges = edgeKeys(base);
    return new GraphDiff(
      GraphDiff.compare(baseNodes, nodeIds(next)),
      GraphDiff.compare(baseEdges, edgeKeys(next)),
      { nodes: baseNodes.size, edges: baseEdges.size },
    );
  }

  private static compare(
    base: ReadonlySet<string>,
    next: ReadonlySet<string>,
  ): SetDiff {
    return {
      removed: [...base].filter((x) => !next.has(x)).sort(),
      added: [...next].filter((x) => !base.has(x)).sort(),
    };
  }

  isEmpty(): boolean {
    return (
      this.nodes.removed.length === 0 &&
      this.nodes.added.length === 0 &&
      this.edges.removed.length === 0 &&
      this.edges.added.length === 0
    );
  }

  /** Текст для человека: сводка, если равны, иначе строки `−…` и `+…`. */
  format(): string {
    if (this.isEmpty()) {
      return `Графы равны — узлов: ${this.size.nodes}, рёбер: ${this.size.edges}`;
    }
    const section = (title: string, d: SetDiff) =>
      d.removed.length + d.added.length === 0
        ? []
        : [
            `${title}:`,
            ...d.removed.map((x) => `  −${x}`),
            ...d.added.map((x) => `  +${x}`),
          ];
    return [
      ...section('Узлы', this.nodes),
      ...section('Рёбра', this.edges),
    ].join('\n');
  }
}

const USAGE =
  'Использование: bun run scripts/graph-diff.ts <база.json> <новый.json> [--without <kind>]…';

/** Ошибка использования CLI — код выхода 2. */
class UsageError extends Error {}

function parseArgs(args: readonly string[]): {
  files: string[];
  without: string[];
} {
  const files: string[] = [];
  const without: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i] as string;
    if (arg === '--without') {
      const kind = args[++i];
      if (kind === undefined || kind.startsWith('--')) {
        throw new UsageError('--without: не указан вид рёбер');
      }
      without.push(kind);
    } else if (arg.startsWith('--')) {
      throw new UsageError(`неизвестный флаг ${arg}`);
    } else {
      files.push(arg);
    }
  }
  if (files.length !== 2) {
    throw new UsageError('нужны два файла графа');
  }
  return { files, without };
}

async function readGraph(path: string): Promise<Graph> {
  let text: string;
  try {
    text = await Bun.file(path).text();
  } catch {
    throw new UsageError(`не читается файл ${path}`);
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new UsageError(`не JSON: ${path}`);
  }
  const g = json as Partial<Graph> | null;
  if (!g || !Array.isArray(g.nodes) || !Array.isArray(g.edges)) {
    throw new UsageError(`не граф (нет nodes или edges): ${path}`);
  }
  return g as Graph;
}

if (import.meta.main) {
  try {
    const { files, without } = parseArgs(process.argv.slice(2));
    const [base, next] = await Promise.all(
      files.map((path) => readGraph(path)),
    );
    const diff = GraphDiff.of(base as Graph, next as Graph, { without });
    console.log(diff.format());
    process.exit(diff.isEmpty() ? 0 : 1);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    console.error(`graph-diff: ${e.message}\n${USAGE}`);
    process.exit(2);
  }
}
