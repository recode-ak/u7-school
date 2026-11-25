import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GraphDiff } from './graph-diff.ts';

// `scripts/graph-diff.ts` (трек u7-layout, Ф0): после фазы переезда раскладки
// граф (`bun run graph`) сравнивается с базой Ф0 — множество ID узлов и
// множество рёбер по ключу (kind, from, to). Версии поставщиков, props, label,
// description, provider, visible не сравниваются; `--without <kind>` снимает
// рёбра вида из обоих графов. Графы — маленькие, во временном каталоге.

const SCRIPT = join(import.meta.dir, 'graph-diff.ts');

type Node = {
  id: string;
  kind: string;
  label: string;
  description: string;
  visible: boolean;
  provider: string;
  props: Record<string, unknown>;
};
type Edge = {
  kind: string;
  from: string;
  to: string;
  provider: string;
  props: Record<string, unknown>;
};
type Graph = {
  format: number;
  app: { name: string; version: string };
  providers: { name: string; version: string }[];
  externals: unknown[];
  nodes: Node[];
  edges: Edge[];
};

const node = (id: string, kind: string, provider = 'dmg-core'): Node => ({
  id,
  kind,
  label: `узел ${id}`,
  description: '',
  visible: true,
  provider,
  props: {},
});

const edge = (
  kind: string,
  from: string,
  to: string,
  provider = 'dmg-core',
): Edge => ({
  kind,
  from,
  to,
  provider,
  props: {},
});

/** База: приложение, два модуля, приложение UI и экран; одно ребро `presents`. */
function baseGraph(): Graph {
  return {
    format: 1,
    app: { name: 'open-school', version: '0.5.0' },
    providers: [
      { name: 'dmg-core', version: '0.6.4' },
      { name: 'dmg-ui', version: '0.5.1' },
    ],
    externals: [],
    nodes: [
      node('open-school', 'app'),
      node('open-school/course', 'module'),
      node('open-school/user', 'module'),
      node('openSchoolBot', 'uiApp', 'dmg-ui'),
      node('openSchoolUi/school/home', 'screen', 'dmg-ui'),
    ],
    edges: [
      edge('dependsOn', 'open-school/course', 'open-school/user'),
      edge('entry', 'openSchoolBot', 'openSchoolUi/school/home', 'dmg-ui'),
      edge(
        'presents',
        'openSchoolBot',
        'openSchoolUi/school/home',
        'dmg-ui-chat',
      ),
    ],
  };
}

const sorted = (xs: readonly string[]) => [...xs].sort();

describe('GraphDiff: что сравнивается', () => {
  test('тот же граф — разницы нет', () => {
    const diff = GraphDiff.of(baseGraph(), baseGraph());

    expect(diff.isEmpty()).toBe(true);
    expect(diff.nodes.removed).toEqual([]);
    expect(diff.nodes.added).toEqual([]);
    expect(diff.edges.removed).toEqual([]);
    expect(diff.edges.added).toEqual([]);
  });

  test('порядок узлов и рёбер не важен', () => {
    const next = baseGraph();
    next.nodes.reverse();
    next.edges.reverse();

    expect(GraphDiff.of(baseGraph(), next).isEmpty()).toBe(true);
  });

  test('изменённый ID узла — узел убран и добавлен, рёбра к нему тоже', () => {
    const next = baseGraph();
    next.nodes = next.nodes.map((n) =>
      n.id === 'open-school/user' ? { ...n, id: 'open-school/person' } : n,
    );
    next.edges = next.edges.map((e) =>
      e.to === 'open-school/user' ? { ...e, to: 'open-school/person' } : e,
    );

    const diff = GraphDiff.of(baseGraph(), next);

    expect(diff.isEmpty()).toBe(false);
    expect(diff.nodes.removed).toEqual(['open-school/user']);
    expect(diff.nodes.added).toEqual(['open-school/person']);
    expect(diff.edges.removed).toEqual([
      'dependsOn open-school/course → open-school/user',
    ]);
    expect(diff.edges.added).toEqual([
      'dependsOn open-school/course → open-school/person',
    ]);
  });

  test('лишний узел — в добавленных, рёбра без изменений', () => {
    const next = baseGraph();
    next.nodes.push(node('open-school/wish', 'module'));

    const diff = GraphDiff.of(baseGraph(), next);

    expect(diff.isEmpty()).toBe(false);
    expect(diff.nodes.added).toEqual(['open-school/wish']);
    expect(diff.nodes.removed).toEqual([]);
    expect(diff.edges.added).toEqual([]);
    expect(diff.edges.removed).toEqual([]);
  });

  test('пропавший узел — в убранных', () => {
    const next = baseGraph();
    next.nodes = next.nodes.filter((n) => n.id !== 'open-school/course');

    const diff = GraphDiff.of(baseGraph(), next);

    expect(diff.nodes.removed).toEqual(['open-school/course']);
    expect(diff.nodes.added).toEqual([]);
  });

  test('ребро другого вида между теми же узлами — убрано одно, добавлено другое', () => {
    const next = baseGraph();
    next.edges = next.edges.map((e) =>
      e.kind === 'entry' ? { ...e, kind: 'leadsTo' } : e,
    );

    const diff = GraphDiff.of(baseGraph(), next);

    expect(diff.isEmpty()).toBe(false);
    expect(diff.edges.removed).toEqual([
      'entry openSchoolBot → openSchoolUi/school/home',
    ]);
    expect(diff.edges.added).toEqual([
      'leadsTo openSchoolBot → openSchoolUi/school/home',
    ]);
  });

  test('ребро развёрнуто (from и to поменялись) — это другое ребро', () => {
    const next = baseGraph();
    next.edges = next.edges.map((e) =>
      e.kind === 'dependsOn' ? { ...e, from: e.to, to: e.from } : e,
    );

    const diff = GraphDiff.of(baseGraph(), next);

    expect(diff.edges.removed).toEqual([
      'dependsOn open-school/course → open-school/user',
    ]);
    expect(diff.edges.added).toEqual([
      'dependsOn open-school/user → open-school/course',
    ]);
  });

  test('несколько различий — все в списках', () => {
    const next = baseGraph();
    next.nodes.push(
      node('open-school/wish', 'module'),
      node('open-school/stream', 'module'),
    );
    next.edges.push(
      edge('dependsOn', 'open-school/wish', 'open-school/user'),
      edge('dependsOn', 'open-school/stream', 'open-school/course'),
    );

    const diff = GraphDiff.of(baseGraph(), next);

    expect(sorted(diff.nodes.added)).toEqual([
      'open-school/stream',
      'open-school/wish',
    ]);
    expect(sorted(diff.edges.added)).toEqual([
      'dependsOn open-school/stream → open-school/course',
      'dependsOn open-school/wish → open-school/user',
    ]);
  });
});

describe('GraphDiff: что не сравнивается', () => {
  test('версии поставщиков и приложения — не различие', () => {
    const next = baseGraph();
    next.app.version = '0.6.0';
    next.providers = [
      { name: 'dmg-core', version: '0.8.0' },
      { name: 'dmg-ui', version: '0.6.0' },
      { name: 'dmg-ui-chat', version: '0.6.0' },
    ];

    expect(GraphDiff.of(baseGraph(), next).isEmpty()).toBe(true);
  });

  test('props узлов и рёбер — не различие', () => {
    const next = baseGraph();
    next.nodes = next.nodes.map((n) => ({
      ...n,
      props: { file: 'новый/путь.ts', scale: 'school' },
    }));
    next.edges = next.edges.map((e) => ({ ...e, props: { mode: 'write' } }));

    expect(GraphDiff.of(baseGraph(), next).isEmpty()).toBe(true);
  });

  test('label, description, provider, visible узла и provider ребра — не различие', () => {
    const next = baseGraph();
    next.nodes = next.nodes.map((n) => ({
      ...n,
      label: 'другая подпись',
      description: 'другое описание',
      provider: 'dmg-ui-web',
      visible: !n.visible,
    }));
    next.edges = next.edges.map((e) => ({ ...e, provider: 'dmg-ui-web' }));

    expect(GraphDiff.of(baseGraph(), next).isEmpty()).toBe(true);
  });

  test('kind узла при том же ID — не различие (сравнивается множество ID)', () => {
    const next = baseGraph();
    next.nodes = next.nodes.map((n) =>
      n.id === 'openSchoolBot' ? { ...n, kind: 'uiSet' } : n,
    );

    expect(GraphDiff.of(baseGraph(), next).isEmpty()).toBe(true);
  });
});

describe('GraphDiff: снятие вида рёбер (without)', () => {
  const withExtraPresents = () => {
    const next = baseGraph();
    next.edges.push(
      edge('presents', 'openSchoolBot', 'openSchoolUi/school', 'dmg-ui-chat'),
    );
    return next;
  };

  test('добавлено ребро presents — без снятия различие', () => {
    const diff = GraphDiff.of(baseGraph(), withExtraPresents());

    expect(diff.isEmpty()).toBe(false);
    expect(diff.edges.added).toEqual([
      'presents openSchoolBot → openSchoolUi/school',
    ]);
  });

  test('добавлено ребро presents — с without presents разницы нет', () => {
    expect(
      GraphDiff.of(baseGraph(), withExtraPresents(), {
        without: ['presents'],
      }).isEmpty(),
    ).toBe(true);
  });

  test('снятие применяется к обоим графам: presents пропал в новом — разницы нет', () => {
    const next = baseGraph();
    next.edges = next.edges.filter((e) => e.kind !== 'presents');

    expect(GraphDiff.of(baseGraph(), next).isEmpty()).toBe(false);
    expect(
      GraphDiff.of(baseGraph(), next, { without: ['presents'] }).isEmpty(),
    ).toBe(true);
  });

  test('снимается только названный вид: изменение другого вида остаётся', () => {
    const next = withExtraPresents();
    next.edges.push(
      edge('dependsOn', 'open-school/user', 'open-school/course'),
    );

    const diff = GraphDiff.of(baseGraph(), next, { without: ['presents'] });

    expect(diff.isEmpty()).toBe(false);
    expect(diff.edges.added).toEqual([
      'dependsOn open-school/user → open-school/course',
    ]);
  });

  test('несколько видов снимаются вместе', () => {
    const next = withExtraPresents();
    next.edges = next.edges.filter((e) => e.kind !== 'entry');

    expect(
      GraphDiff.of(baseGraph(), next, { without: ['presents'] }).isEmpty(),
    ).toBe(false);
    expect(
      GraphDiff.of(baseGraph(), next, {
        without: ['presents', 'entry'],
      }).isEmpty(),
    ).toBe(true);
  });

  test('снятие вида рёбер не трогает узлы', () => {
    const next = baseGraph();
    next.nodes = next.nodes.filter((n) => n.id !== 'openSchoolUi/school/home');
    next.edges = next.edges.filter((e) => e.to !== 'openSchoolUi/school/home');

    const diff = GraphDiff.of(baseGraph(), next, {
      without: ['presents', 'entry'],
    });

    expect(diff.isEmpty()).toBe(false);
    expect(diff.nodes.removed).toEqual(['openSchoolUi/school/home']);
  });
});

describe('scripts/graph-diff.ts (CLI)', () => {
  let dir: string;
  let base: string;

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'u7-graph-diff-'));
    base = join(dir, 'graph-0.json');
    await Bun.write(base, JSON.stringify(baseGraph(), null, 2));
  });

  afterAll(() => rm(dir, { recursive: true, force: true }));

  async function write(name: string, graph: Graph): Promise<string> {
    const path = join(dir, name);
    await Bun.write(path, JSON.stringify(graph, null, 2));
    return path;
  }

  function run(args: string[]) {
    const proc = Bun.spawnSync(['bun', 'run', SCRIPT, ...args]);
    return {
      code: proc.exitCode,
      stdout: proc.stdout.toString(),
      stderr: proc.stderr.toString(),
    };
  }

  test('граф сам с собой — код 0 и сводка: число узлов и рёбер', () => {
    const res = run([base, base]);

    expect(res.code).toBe(0);
    expect(res.stdout).toContain('узлов: 5');
    expect(res.stdout).toContain('рёбер: 3');
  });

  test('изменён только props и версии — код 0', async () => {
    const next = baseGraph();
    next.providers = [{ name: 'dmg-core', version: '0.8.0' }];
    next.edges = next.edges.map((e) => ({ ...e, props: { file: 'x.ts' } }));
    const path = await write('props.json', next);

    expect(run([base, path]).code).toBe(0);
  });

  test('изменённый ID узла — код 1, в выводе убранный и добавленный узел и рёбра', async () => {
    const next = baseGraph();
    next.nodes = next.nodes.map((n) =>
      n.id === 'open-school/user' ? { ...n, id: 'open-school/person' } : n,
    );
    next.edges = next.edges.map((e) =>
      e.to === 'open-school/user' ? { ...e, to: 'open-school/person' } : e,
    );
    const path = await write('renamed.json', next);

    const res = run([base, path]);

    expect(res.code).toBe(1);
    expect(res.stdout).toContain('−open-school/user');
    expect(res.stdout).toContain('+open-school/person');
    expect(res.stdout).toContain(
      '−dependsOn open-school/course → open-school/user',
    );
    expect(res.stdout).toContain(
      '+dependsOn open-school/course → open-school/person',
    );
  });

  test('лишний узел — код 1 и он в выводе', async () => {
    const next = baseGraph();
    next.nodes.push(node('open-school/wish', 'module'));
    const path = await write('extra-node.json', next);

    const res = run([base, path]);

    expect(res.code).toBe(1);
    expect(res.stdout).toContain('+open-school/wish');
  });

  test('добавлено ребро presents: без флага — код 1, с --without presents — код 0', async () => {
    const next = baseGraph();
    next.edges.push(
      edge('presents', 'openSchoolBot', 'openSchoolUi/school', 'dmg-ui-chat'),
    );
    const path = await write('extra-presents.json', next);

    const plain = run([base, path]);
    expect(plain.code).toBe(1);
    expect(plain.stdout).toContain(
      '+presents openSchoolBot → openSchoolUi/school',
    );

    expect(run([base, path, '--without', 'presents']).code).toBe(0);
  });

  test('--without повторяется: снимаются все названные виды', async () => {
    const next = baseGraph();
    next.edges = next.edges.filter((e) => e.kind === 'dependsOn');
    const path = await write('no-ui-edges.json', next);

    expect(run([base, path, '--without', 'presents']).code).toBe(1);
    expect(
      run([base, path, '--without', 'presents', '--without', 'entry']).code,
    ).toBe(0);
  });

  test('без аргументов — код 2 и подсказка использования', () => {
    const res = run([]);

    expect(res.code).toBe(2);
    expect(`${res.stdout}${res.stderr}`).toContain('graph-diff');
  });

  test('один файл вместо двух — код 2', () => {
    expect(run([base]).code).toBe(2);
  });

  test('--without без вида — код 2', () => {
    expect(run([base, base, '--without']).code).toBe(2);
  });

  test('файл не читается — код 2 и путь в сообщении', () => {
    const missing = join(dir, 'нет-такого.json');
    const res = run([base, missing]);

    expect(res.code).toBe(2);
    expect(`${res.stdout}${res.stderr}`).toContain(missing);
  });

  test('файл не JSON — код 2', async () => {
    const path = join(dir, 'broken.json');
    await Bun.write(path, '{ это не json');

    expect(run([base, path]).code).toBe(2);
  });

  test('JSON, но не граф (нет nodes или edges) — код 2', async () => {
    const path = join(dir, 'not-graph.json');
    await Bun.write(path, JSON.stringify({ format: 1, app: { name: 'x' } }));

    expect(run([path, base]).code).toBe(2);
  });
});
