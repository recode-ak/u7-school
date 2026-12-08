import { expect, test } from 'bun:test';
import {
  bash,
  textBlock,
  toolUse,
  transcript,
} from './agent-trails.test-kit.ts';
import { CallClassifier } from './call-classifier.ts';
import { GraphIdSet } from './graph-id-set.ts';
import { TrailSummary } from './trail-summary.ts';
import { TranscriptReader } from './transcript-reader.ts';

// Токены по Р-2: output хода с вызовом + (input + cache_creation) следующего хода
// того же файла; ход с несколькими вызовами делит поровну; cache_read не считается.

const reader = new TranscriptReader();
const summary = new TrailSummary(new CallClassifier(new GraphIdSet([])));

const read = (path: string) => toolUse('Read', { file_path: path });

/** Три хода: обход; два вызова (запрос и прочее); последний без следующего хода. */
const THREE_TURNS = transcript([
  {
    id: 't1',
    usage: { input: 5, cacheCreation: 10, cacheRead: 9999, output: 100 },
    blocks: [read('/r/docs/state/index.md')],
  },
  {
    id: 't2',
    usage: { input: 3, cacheCreation: 20, cacheRead: 5000, output: 50 },
    blocks: [bash('bunx dmg-core impact X'), bash('ls')],
  },
  {
    id: 't3',
    usage: { input: 2, cacheCreation: 30, cacheRead: 7777, output: 40 },
    blocks: [bash('echo done')],
  },
]);

test('токены вызовов: следующий ход, поровну между блоками, последний без входа, cache_read нигде', () => {
  const result = summary.summarize([reader.parse(THREE_TURNS)]);

  const total = result.total;
  expect(total.byClass.обход.tokens).toBe(100 + (3 + 20));
  expect(total.byClass.запрос.tokens).toBe((50 + (2 + 30)) / 2);
  expect(total.byClass.прочее.tokens).toBe((50 + (2 + 30)) / 2 + 40);
  expect(total.calls).toBe(4);
  expect(total.turns).toBe(3);
});

test('новые токены файла — сумма input + cache_creation + output по ходам, без cache_read', () => {
  const result = summary.summarize([reader.parse(THREE_TURNS)]);

  expect(result.total.newTokens).toBe(
    5 + 10 + 100 + (3 + 20 + 50) + (2 + 30 + 40),
  );
});

test('счётчики по классам и подвидам обхода', () => {
  const text = transcript([
    { id: 'a', blocks: [read('/r/docs/state/a.md')] },
    { id: 'b', blocks: [read('/r/docs/state/b.md')] },
    { id: 'c', blocks: [read('/r/.dmg/graph.json')] },
    { id: 'd', blocks: [bash('bunx dmg-core show X')] },
    { id: 'e', blocks: [bash('ls'), textBlock()] },
  ]);

  const { total } = summary.summarize([reader.parse(text)]);

  expect(total.byClass.обход.calls).toBe(3);
  expect(total.byClass.обход.via).toEqual({ state: 2, graph: 1, id: 0 });
  expect(total.byClass.запрос.calls).toBe(1);
  expect(total.byClass.прочее.calls).toBe(1);
});

test('образцы: команды обхода и запроса по порядку, не больше трёх на класс', () => {
  const text = transcript(
    [1, 2, 3, 4, 5].map((n) => ({
      id: `q${n}`,
      blocks: [bash(`bunx dmg-core show node${n}`)],
    })),
  );

  const { total } = summary.summarize([reader.parse(text)]);

  expect(total.samples.запрос).toEqual([
    'bunx dmg-core show node1',
    'bunx dmg-core show node2',
    'bunx dmg-core show node3',
  ]);
  expect(total.samples.обход).toEqual([]);
});

test('сессия включает субагентов; итого равно сумме по сессиям', () => {
  const session = transcript([
    {
      id: 's1',
      blocks: [toolUse('Agent', { description: 'T3' })],
      usage: { output: 10 },
    },
  ]);
  const agent = transcript([
    {
      id: 'g1',
      sessionId: 'sess0001-aaaa-bbbb',
      agentId: 'ag1',
      usage: { output: 30 },
      blocks: [read('/r/docs/state/a.md')],
    },
  ]);
  const other = transcript([
    {
      id: 'o1',
      sessionId: 'sess0002-cccc',
      usage: { output: 5 },
      blocks: [bash('ls')],
    },
  ]);

  const result = summary.summarize([
    reader.parse(session),
    { ...reader.parse(agent), label: 'T3-opus' },
    reader.parse(other),
  ]);

  expect(result.sessions.map((s) => s.sessionId).sort()).toEqual([
    'sess0001-aaaa-bbbb',
    'sess0002-cccc',
  ]);
  const first = result.sessions.find(
    (s) => s.sessionId === 'sess0001-aaaa-bbbb',
  );
  expect(first?.agents).toHaveLength(1);
  expect(first?.agents[0]?.label).toBe('T3-opus');
  expect(first?.own.calls).toBe(1);
  expect(first?.agents[0]?.byClass.обход.calls).toBe(1);
  expect(first?.total.calls).toBe(2);
  expect(first?.total.byClass.обход.via.state).toBe(1);
  expect(first?.total.newTokens).toBe(40);
  expect(result.total.calls).toBe(3);
  expect(result.total.newTokens).toBe(45);
});

test('skipped файлов суммируется в итог', () => {
  const broken = `{битая\n${transcript([{ id: 'm', blocks: [bash('ls')] }])}`;

  const result = summary.summarize([
    reader.parse(broken),
    reader.parse(broken),
  ]);

  expect(result.skipped).toBe(2);
});

test('диапазон времени сессии — первый и последний ход', () => {
  const text = transcript([
    { id: 'a', timestamp: '2026-12-01T10:00:00.000Z', blocks: [bash('ls')] },
    { id: 'b', timestamp: '2026-12-01T11:30:00.000Z', blocks: [bash('ls')] },
  ]);

  const result = summary.summarize([reader.parse(text)]);

  expect(result.sessions[0]?.own.firstTimestamp).toBe(
    '2026-12-01T10:00:00.000Z',
  );
  expect(result.sessions[0]?.own.lastTimestamp).toBe(
    '2026-12-01T11:30:00.000Z',
  );
});
