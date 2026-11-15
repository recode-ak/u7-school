import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { AppGraph } from 'dmg-core/graph';
import { useTempDir } from 'dmg-core/testing';
import { U7SchoolGraph } from './u7-school.graph';

const ROOT = join(import.meta.dir, '..');

describe('граф школы', () => {
  test('корень графа — приложение u7-school масштаба school', () => {
    const g = new AppGraph(U7SchoolGraph).build();
    expect(g.roots().map((n) => n.id)).toEqual(['u7-school']);
    expect(g.node('u7-school')).toMatchObject({
      kind: 'app',
      provider: 'dmg-core',
      visible: false,
      props: { scale: 'school' },
    });
  });

  test('у школы один поставщик dmg-core и нет внешних Def', () => {
    const doc = new AppGraph(U7SchoolGraph).document('0.0.0').toJSON();
    expect(doc.providers.map((p) => p.name)).toEqual(['dmg-core']);
    expect(doc.externals).toEqual([]);
  });
});

describe('bun run graph', () => {
  const tmp = useTempDir('u7-graph-');

  test('bun run graph пишет граф с версией из package.json', async () => {
    const out = tmp().file('a.json');
    const proc = Bun.spawn(['bun', 'run', 'graph', '--out', out], {
      cwd: ROOT,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    expect(await proc.exited).toBe(0);
    const { version } = await Bun.file(join(ROOT, 'package.json')).json();
    expect(JSON.parse(await Bun.file(out).text()).app).toEqual({
      name: 'u7-school',
      version,
    });
  }, 60_000);
});
