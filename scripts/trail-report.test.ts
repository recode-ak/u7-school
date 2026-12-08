import { expect, test } from 'bun:test';
import { bash, toolUse, transcript } from './agent-trails.test-kit.ts';
import { CallClassifier } from './call-classifier.ts';
import { GraphIdSet } from './graph-id-set.ts';
import { TrailReport } from './trail-report.ts';
import { TrailSummary } from './trail-summary.ts';
import { TranscriptReader } from './transcript-reader.ts';

// Вывод: текст по сессиям с вложенными субагентами и JSON одной строкой.

const SESSION = 'sess0001-aaaa-bbbb';
const reader = new TranscriptReader();
const summarizer = new TrailSummary(new CallClassifier(new GraphIdSet([])));

function reportOf(sessionTurns: Parameters<typeof transcript>[0]): TrailReport {
  const agent = transcript([
    {
      id: 'g1',
      sessionId: SESSION,
      agentId: 'ag000001-xyz',
      usage: { output: 20 },
      blocks: [bash('cd /r/docs/state && cat index.md')],
    },
  ]);
  const summary = summarizer.summarize([
    reader.parse(transcript(sessionTurns)),
    { ...reader.parse(agent), label: 'T3-opus' },
  ]);
  return new TrailReport(summary);
}

const BASE = [
  {
    id: 'm1',
    usage: { output: 10 },
    blocks: [bash('bunx dmg-core show open-school/course')],
  },
  {
    id: 'm2',
    usage: { output: 10 },
    blocks: [toolUse('Agent', { description: 'T3' })],
  },
];

test('текст: строка сессии, классы с подвидами, субагент с меткой, допущения', () => {
  const text = reportOf(BASE).text();

  expect(text).toContain('sess0001');
  expect(text).not.toContain(SESSION);
  expect(text).toContain('2026-12-01');
  expect(text).toMatch(
    /обход \(state \d+, graph \d+, id \d+\): \d+, \d+ токенов/,
  );
  expect(text).toMatch(/запрос: 1, \d+ токенов/);
  expect(text).toMatch(/прочее: 1, \d+ токенов/);
  expect(text).toContain('ag000001');
  expect(text).toContain('T3-opus');
  expect(text).toContain('Допущения');
  expect(text).toContain('skipped');
});

test('субагент идёт под своей сессией, после её строки', () => {
  const text = reportOf(BASE).text();

  expect(text.indexOf('sess0001')).toBeLessThan(text.indexOf('ag000001'));
});

test('образцы: до трёх на класс, обрезка до 100 знаков, перевод строки — пробел', () => {
  const long = `bunx dmg-core show ${'x'.repeat(150)}`;
  const turns = [
    { id: 'a', blocks: [bash(long)] },
    { id: 'b', blocks: [bash('bunx dmg-core show id2')] },
    { id: 'c', blocks: [bash('bunx dmg-core show id3')] },
    { id: 'd', blocks: [bash('bunx dmg-core show id4')] },
    { id: 'e', blocks: [bash('cd /r/docs/state &&\ncat index.md')] },
  ];

  const text = reportOf(turns).text();

  expect(text).toContain('bunx dmg-core show id2');
  expect(text).toContain('bunx dmg-core show id3');
  expect(text).not.toContain('bunx dmg-core show id4');
  expect(text).toContain('x'.repeat(80));
  expect(text).not.toContain('x'.repeat(101));
  expect(text).toContain('cd /r/docs/state && cat index.md');
});

test('json: одна строка, тот же объект сводки', () => {
  const report = reportOf(BASE);

  const json = report.json().trim();

  expect(json).not.toContain('\n');
  const parsed = JSON.parse(json);
  expect(parsed.sessions).toHaveLength(1);
  expect(parsed.sessions[0].sessionId).toBe(SESSION);
  expect(parsed.sessions[0].agents).toHaveLength(1);
  expect(parsed.total.calls).toBe(3);
});
