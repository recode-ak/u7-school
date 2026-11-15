import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { AppGraph } from 'dmg-core/graph';
import { useTempDir } from 'dmg-core/testing';
import { U7SchoolGraph } from './u7-school.graph';

const ROOT = join(import.meta.dir, '..');

describe('граф школы', () => {
  test('корень — приложение с модулями школы', () => {
    const g = new AppGraph(U7SchoolGraph).build();
    expect(g.roots().map((n) => n.id)).toEqual(['u7-school']);
    expect(g.node('u7-school')).toMatchObject({
      kind: 'app',
      provider: 'dmg-core',
      visible: false,
      props: { scale: 'school' },
    });
    expect(g.children('u7-school').map((n) => n.id)).toEqual([
      'u7-school/course',
      'u7-school/dossier',
      'u7-school/peer-review',
      'u7-school/questionnaire',
      'u7-school/stream',
      'u7-school/user',
      'u7-school/wish',
    ]);
  });

  test('у каждого элемента есть поставщик, у узлов — признаки visible и exposed', () => {
    const doc = new AppGraph(U7SchoolGraph).document('0.0.0').toJSON();
    expect(doc.providers.map((p) => p.name)).toEqual(['dmg-core']);
    expect(
      [...doc.nodes, ...doc.edges].filter((x) => x.provider !== 'dmg-core'),
    ).toEqual([]);
    expect(doc.externals).toEqual([]);
    const published = doc.nodes.filter(
      (n) => n.kind === 'useCase' || n.kind === 'event',
    );
    expect(published.length).toBeGreaterThan(0);
    expect(
      published.filter((n) => typeof n.props?.exposed !== 'boolean'),
    ).toEqual([]);
    expect(doc.nodes.filter((n) => typeof n.visible !== 'boolean')).toEqual([]);
  });
});

describe('bun run graph', () => {
  const tmp = useTempDir('u7-graph-');

  async function graph(out: string) {
    const proc = Bun.spawn(['bun', 'run', 'graph', '--out', out], {
      cwd: ROOT,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const text = await new Response(proc.stdout).text();
    return { code: await proc.exited, text };
  }

  test('пишет файл детерминированно, версия — из package.json', async () => {
    const a = tmp().file('a.json');
    const b = tmp().file('b.json');
    const first = await graph(a);
    const second = await graph(b);
    expect(first.code).toBe(0);
    expect(second.code).toBe(0);
    expect(first.text.startsWith(`Записан: ${a} (узлов — `)).toBe(true);
    expect(await Bun.file(a).bytes()).toEqual(await Bun.file(b).bytes());
    const { version } = await Bun.file(join(ROOT, 'package.json')).json();
    expect(JSON.parse(await Bun.file(a).text()).app).toEqual({
      name: 'u7-school',
      version,
    });
  }, 60_000);
});
