/** Минимальная длина хвоста id, по которой он считается словом словаря. */
const MIN_TAIL = 8;

/**
 * Словарь id графа: полные id с `/` и уникальные хвосты последнего сегмента
 * длиной не короче 8 знаков. Нужен, чтобы отличить `grep` по id графа от прочих.
 * @see graph-id-set.test.ts
 */
export class GraphIdSet {
  private readonly words = new Set<string>();

  constructor(ids: readonly string[]) {
    const tailCount = new Map<string, number>();
    for (const id of ids) {
      if (id.includes('/')) this.words.add(id);
      const tail = GraphIdSet.tailOf(id);
      tailCount.set(tail, (tailCount.get(tail) ?? 0) + 1);
    }
    for (const [tail, count] of tailCount) {
      if (count === 1 && tail.length >= MIN_TAIL) this.words.add(tail);
    }
  }

  /** Словарь из `nodes[].id` файла `graph.json`. */
  static async fromFile(path: string): Promise<GraphIdSet> {
    const json: unknown = JSON.parse(await Bun.file(path).text());
    const ids: string[] = [];
    if (typeof json === 'object' && json !== null && 'nodes' in json) {
      const nodes: unknown = json.nodes;
      if (Array.isArray(nodes)) {
        for (const node of nodes) {
          if (typeof node === 'object' && node !== null && 'id' in node) {
            if (typeof node.id === 'string') ids.push(node.id);
          }
        }
      }
    }
    return new GraphIdSet(ids);
  }

  has(word: string): boolean {
    return this.words.has(word);
  }

  private static tailOf(id: string): string {
    return id.slice(id.lastIndexOf('/') + 1);
  }
}
