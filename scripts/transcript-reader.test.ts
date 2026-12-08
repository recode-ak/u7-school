import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  bash,
  jsonl,
  TrailTree,
  textBlock,
  thinkingBlock,
  toolUse,
  transcript,
  turnRows,
} from './agent-trails.test-kit.ts';
import { TranscriptReader } from './transcript-reader.ts';

// Читатель транскриптов: строки → ходы (склейка по message.id), период, диск.

describe('TranscriptReader.parse: склейка строк в ходы', () => {
  const reader = new TranscriptReader();

  test('три строки одного message.id — один ход, usage один раз', () => {
    const text = transcript([
      {
        id: 'msg_1',
        usage: { input: 5, cacheCreation: 10, cacheRead: 20, output: 7 },
        blocks: [thinkingBlock(), textBlock(), bash('ls')],
      },
    ]);

    const parsed = reader.parse(text);

    expect(parsed.turns).toHaveLength(1);
    expect(parsed.turns[0]?.id).toBe('msg_1');
    expect(parsed.turns[0]?.usage).toEqual({
      input: 5,
      cacheCreation: 10,
      cacheRead: 20,
      output: 7,
    });
    expect(parsed.turns[0]?.calls).toHaveLength(1);
    expect(parsed.skipped).toBe(0);
  });

  test('ход из трёх tool_use держит три вызова с именами и входом', () => {
    const text = transcript([
      {
        id: 'msg_2',
        blocks: [
          toolUse('Read', { file_path: '/a' }, 'toolu_1'),
          bash('pwd'),
          toolUse('Agent', { description: 'T1' }, 'toolu_3'),
        ],
      },
    ]);

    const turn = reader.parse(text).turns[0];

    expect(turn?.calls.map((c) => c.name)).toEqual(['Read', 'Bash', 'Agent']);
    expect(turn?.calls[0]).toEqual({
      id: 'toolu_1',
      name: 'Read',
      input: { file_path: '/a' },
    });
  });

  test('сессия и субагент определяются по строкам; порядок ходов сохраняется', () => {
    const text = transcript([
      { id: 'm1', sessionId: 'sess-x', agentId: 'ag1', blocks: [textBlock()] },
      { id: 'm2', sessionId: 'sess-x', agentId: 'ag1', blocks: [textBlock()] },
    ]);

    const parsed = reader.parse(text);

    expect(parsed.sessionId).toBe('sess-x');
    expect(parsed.agentId).toBe('ag1');
    expect(parsed.turns.map((t) => t.id)).toEqual(['m1', 'm2']);
  });

  test('строка сессии — без agentId', () => {
    const parsed = reader.parse(
      transcript([{ id: 'm', blocks: [textBlock()] }]),
    );

    expect(parsed.agentId).toBeUndefined();
  });

  test('неизвестные типы строк пропущены молча, не считаются битыми', () => {
    const rows = [
      { type: 'user', message: { content: 'привет' } },
      { type: 'attachment' },
      { type: 'файл-из-будущего', x: 1 },
      ...turnRows({ id: 'm1', blocks: [bash('ls')] }),
    ];

    const parsed = reader.parse(jsonl(rows));

    expect(parsed.turns).toHaveLength(1);
    expect(parsed.skipped).toBe(0);
  });

  test('битая строка JSON пропущена и посчитана в skipped', () => {
    const good = transcript([{ id: 'm1', blocks: [bash('ls')] }]);

    const parsed = reader.parse(`{это не json\n${good}{"type":"assistant"\n`);

    expect(parsed.turns).toHaveLength(1);
    expect(parsed.skipped).toBe(2);
  });

  test('строки без message.id — каждая отдельным ходом', () => {
    const text = transcript([{ blocks: [bash('a'), bash('b')] }]);

    expect(reader.parse(text).turns).toHaveLength(2);
  });
});

describe('TranscriptReader: период', () => {
  const at = (timestamp: string) => ({
    id: `m-${timestamp}`,
    timestamp,
    blocks: [bash('ls')],
  });

  test('границы since и until включительно, по timestamp хода (UTC)', () => {
    const reader = new TranscriptReader({
      since: '2026-12-02',
      until: '2026-12-03',
    });
    const text = transcript([
      at('2026-12-01T23:59:59.999Z'),
      at('2026-12-02T00:00:00.000Z'),
      at('2026-12-03T23:59:59.999Z'),
      at('2026-12-04T00:00:00.000Z'),
    ]);

    expect(reader.parse(text).turns.map((t) => t.timestamp)).toEqual([
      '2026-12-02T00:00:00.000Z',
      '2026-12-03T23:59:59.999Z',
    ]);
  });

  test('без границ — все ходы', () => {
    const text = transcript([
      at('2020-01-01T00:00:00Z'),
      at('2030-01-01T00:00:00Z'),
    ]);

    expect(new TranscriptReader().parse(text).turns).toHaveLength(2);
  });
});

describe('TranscriptReader.read: диск', () => {
  const SLUG = '-work-copy';
  const SID = 'sess0001-aaaa-bbbb';
  let tree: TrailTree;

  beforeAll(async () => {
    tree = await TrailTree.create();
    await tree.addSession(
      SLUG,
      SID,
      transcript([
        { id: 'p1', blocks: [toolUse('Agent', { description: 'T3' })] },
      ]),
    );
    await tree.addSession(
      SLUG,
      'zzzz9999-cccc',
      transcript([
        { id: 'o1', sessionId: 'zzzz9999-cccc', blocks: [bash('ls')] },
      ]),
    );
    await tree.addAgent(
      SLUG,
      SID,
      'ag000001',
      transcript([{ id: 'a1', agentId: 'ag000001', blocks: [bash('ls')] }]),
      { description: 'T3-opus', agentType: 'dmg-author' },
    );
    await tree.addAgent(
      SLUG,
      SID,
      'ag000002',
      transcript([{ id: 'a2', agentId: 'ag000002', blocks: [bash('ls')] }]),
    );
    await tree.addAgent(
      SLUG,
      SID,
      'ag000003',
      transcript([{ id: 'a3', agentId: 'ag000003', blocks: [bash('ls')] }]),
      '{битый meta',
    );
  });

  afterAll(() => tree.remove());

  test('сессии и субагенты читаются; субагент привязан к родителю по sessionId', async () => {
    const files = await new TranscriptReader().read([tree.projectDir(SLUG)]);

    const sessions = files.filter((f) => f.agentId === undefined);
    const agents = files.filter((f) => f.agentId !== undefined);
    expect(sessions.map((f) => f.sessionId).sort()).toEqual([
      SID,
      'zzzz9999-cccc',
    ]);
    expect(agents.map((f) => f.agentId).sort()).toEqual([
      'ag000001',
      'ag000002',
      'ag000003',
    ]);
    expect(agents.every((f) => f.sessionId === SID)).toBe(true);
  });

  test('метка — description из meta; нет meta или он битый — без метки и без ошибки', async () => {
    const files = await new TranscriptReader().read([tree.projectDir(SLUG)]);
    const label = (agentId: string) =>
      files.find((f) => f.agentId === agentId)?.label;

    expect(label('ag000001')).toBe('T3-opus');
    expect(label('ag000002')).toBeUndefined();
    expect(label('ag000003')).toBeUndefined();
  });

  test('--session: префикс отбирает сессию вместе с её субагентами', async () => {
    const files = await new TranscriptReader({ session: 'sess' }).read([
      tree.projectDir(SLUG),
    ]);

    expect(files).toHaveLength(4);
    expect(files.every((f) => f.sessionId === SID)).toBe(true);
  });

  test('несколько каталогов читаются вместе', async () => {
    const other = await TrailTree.create();
    try {
      await other.addSession(
        '-other',
        'qqqq0000-dddd',
        transcript([
          { id: 'q1', sessionId: 'qqqq0000-dddd', blocks: [bash('ls')] },
        ]),
      );

      const files = await new TranscriptReader().read([
        tree.projectDir(SLUG),
        other.projectDir('-other'),
      ]);

      expect(files.map((f) => f.sessionId)).toContain('qqqq0000-dddd');
      expect(files).toHaveLength(6);
    } finally {
      await other.remove();
    }
  });
});
