import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import {
  bash,
  TrailTree,
  textBlock,
  toolUse,
  transcript,
} from './agent-trails.test-kit.ts';

// CLI agent-trails: только проводка и коды выхода (0 — отчёт, 2 — ошибка ввода).

const SCRIPT = join(import.meta.dir, 'agent-trails.ts');
const WORKTREE = '/srv/demo.work/u7-copy';
const SLUG = '-srv-demo-work-u7-copy';
const SID = 'sess0001-aaaa-bbbb';

let tree: TrailTree;
let graph: string;

beforeAll(async () => {
  tree = await TrailTree.create();
  graph = await tree.writeGraph(['open-school/course/createReview']);
  await tree.addSession(
    SLUG,
    SID,
    transcript([
      {
        id: 'm1',
        timestamp: '2026-12-01T10:00:00.000Z',
        blocks: [bash('bunx dmg-core show X')],
      },
      {
        id: 'm2',
        timestamp: '2026-12-01T10:01:00.000Z',
        blocks: [toolUse('Agent', { description: 'T1' })],
      },
      {
        id: 'm3',
        timestamp: '2026-12-01T10:02:00.000Z',
        blocks: [textBlock()],
      },
    ]),
  );
});

afterAll(() => tree.remove());

function run(args: string[]) {
  const proc = Bun.spawnSync(['bun', SCRIPT, ...args]);
  return {
    code: proc.exitCode,
    out: `${proc.stdout.toString()}${proc.stderr.toString()}`,
    stdout: proc.stdout.toString(),
  };
}

const base = () => ['--root', tree.root, '--graph', graph];

describe('scripts/agent-trails.ts (CLI)', () => {
  test('отчёт по --worktree: код 0, сессия, классы и «Допущения»', () => {
    const res = run([...base(), '--worktree', WORKTREE]);

    expect(res.code).toBe(0);
    expect(res.stdout).toContain('sess0001');
    expect(res.stdout).toContain('запрос: 1');
    expect(res.stdout).toContain('Допущения');
  });

  test('--json: stdout парсится как один объект сводки', () => {
    const res = run([...base(), '--dir', tree.projectDir(SLUG), '--json']);

    expect(res.code).toBe(0);
    const parsed = JSON.parse(res.stdout);
    expect(parsed.sessions).toHaveLength(1);
    expect(parsed.total.calls).toBe(2);
  });

  test('период без ходов — код 0 и сообщение, не ошибка', () => {
    const res = run([
      ...base(),
      '--worktree',
      WORKTREE,
      '--since',
      '2027-01-01',
    ]);

    expect(res.code).toBe(0);
    expect(res.out).toContain('нет ходов');
  });

  test('ошибка ввода — код 2: без --dir и --worktree, неизвестный флаг, битая дата, нет каталога, нет графа, короткий --session', () => {
    const dir = ['--dir', tree.projectDir(SLUG)];
    const cases: Record<string, string[]> = {
      'нет --dir и --worktree': base(),
      'неизвестный флаг': [...base(), ...dir, '--nope'],
      'битая дата': [...base(), ...dir, '--since', '2026-13-45'],
      'нет каталога': [...base(), '--dir', join(tree.root, 'нет-такого')],
      'нет графа': [
        '--root',
        tree.root,
        ...dir,
        '--graph',
        join(tree.root, 'нет.json'),
      ],
      'since позже until': [
        ...base(),
        ...dir,
        '--since',
        '2026-12-05',
        '--until',
        '2026-12-01',
      ],
      'короткий session': [...base(), ...dir, '--session', 'abc'],
    };

    const codes = Object.fromEntries(
      Object.entries(cases).map(([name, args]) => [name, run(args).code]),
    );

    expect(codes).toEqual({
      'нет --dir и --worktree': 2,
      'неизвестный флаг': 2,
      'битая дата': 2,
      'нет каталога': 2,
      'нет графа': 2,
      'since позже until': 2,
      'короткий session': 2,
    });
  });

  test('ничего не пишет: дерево каталога до и после прогона одинаково', async () => {
    const before = await tree.snapshot();

    const codes = [
      run([...base(), '--worktree', WORKTREE]).code,
      run([...base(), '--worktree', WORKTREE, '--json']).code,
    ];

    expect(codes).toEqual([0, 0]);

    expect(await tree.snapshot()).toEqual(before);
  });
});
