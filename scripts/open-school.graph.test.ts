import { describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import { useTempDir } from 'dmg-core/testing';

const ROOT = join(import.meta.dir, '..');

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
      name: 'open-school',
      version,
    });
  }, 60_000);
});
