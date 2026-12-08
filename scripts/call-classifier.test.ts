import { expect, test } from 'bun:test';
import { bashCall as bash, call as toolUse } from './agent-trails.test-kit.ts';
import type { CallClass, ToolCall } from './agent-trails.types.ts';
import { CallClassifier } from './call-classifier.ts';
import { GraphIdSet } from './graph-id-set.ts';

// Классификатор вызова: обход (state | graph | id) · запрос · прочее.

const classifier = new CallClassifier(
  new GraphIdSet([
    'open-school/course/createReview',
    'open-school/course/listCourses',
    'open-school/stream/listCourses',
    'open-school/wish/prev',
  ]),
);

type Case = { call: ToolCall; expected: CallClass };

const state: CallClass = { kind: 'обход', via: 'state' };
const graph: CallClass = { kind: 'обход', via: 'graph' };
const byId: CallClass = { kind: 'обход', via: 'id' };
const query: CallClass = { kind: 'запрос' };
const other: CallClass = { kind: 'прочее' };

function run(cases: Case[]): CallClass[] {
  return cases.map((c) => classifier.classify(c.call));
}

test('обход state и graph: Read, Grep, Bash (подстрока в command) — по пути', () => {
  const cases: Case[] = [
    {
      call: toolUse('Read', { file_path: '/r/docs/state/modules/wish.md' }),
      expected: state,
    },
    { call: bash('cd /r/docs/state && cat index.md'), expected: state },
    {
      call: toolUse('Grep', { pattern: 'foo', path: '/r/docs/state' }),
      expected: state,
    },
    {
      call: toolUse('Grep', { pattern: 'foo', glob: 'docs/state/**/*.md' }),
      expected: state,
    },
    {
      call: toolUse('Read', { file_path: '/r/.dmg/graph.json' }),
      expected: graph,
    },
    { call: bash('jq .nodes /r/.dmg/graph.json'), expected: graph },
  ];

  expect(run(cases)).toEqual(cases.map((c) => c.expected));
});

test('`docs/state` — только каталог: файл кода `docs/state-docs.ts` и `docs/states` — прочее; каталог в конце строки и в кавычках — обход', () => {
  const cases: Case[] = [
    { call: bash('cat src/graph/docs/state-docs.ts'), expected: other },
    {
      call: toolUse('Read', {
        file_path: '/p/src/graph/docs/state-docs.code.test.ts',
      }),
      expected: other,
    },
    { call: bash('ls docs/states'), expected: other },
    { call: bash('ls docs/state'), expected: state },
    { call: bash('grep -rl foo "docs/state" | head'), expected: state },
  ];

  expect(run(cases)).toEqual(cases.map((c) => c.expected));
});

test('обход id: grep по полному id и уникальному хвосту; повторяющийся хвост, короткий и обычное слово — прочее', () => {
  const cases: Case[] = [
    {
      call: toolUse('Grep', {
        pattern: 'open-school/course/createReview',
        path: 'src',
      }),
      expected: byId,
    },
    { call: toolUse('Grep', { pattern: 'createReview' }), expected: byId },
    { call: bash('grep -rn createReview platform/'), expected: byId },
    { call: bash('rg open-school/course/createReview'), expected: byId },
    { call: bash('grep -rn listCourses src'), expected: other },
    { call: bash('grep -rn prev src'), expected: other },
    {
      call: bash('grep -rn "createReview\\|otherThing" src'),
      expected: byId,
    },
    {
      call: bash('grep -E "foo\\|open-school/stream/listCourses" .'),
      expected: byId,
    },
    { call: bash('grep -n -E "foo|createReview" src'), expected: byId },
    {
      call: bash("cat a.ts; grep -n 'bar|open-school/stream/listCourses' ."),
      expected: byId,
    },
    { call: bash('cat x | grep foo'), expected: other },
    { call: bash('grep -rn TODO src'), expected: other },
    { call: toolUse('Grep', { pattern: 'TODO' }), expected: other },
  ];

  expect(run(cases)).toEqual(cases.map((c) => c.expected));
});

test('сегменты команды: id в grep после «;» — обход; id в cat или за ls — нет', () => {
  const cases: Case[] = [
    { call: bash('cat a.ts; grep createReview src'), expected: byId },
    { call: bash('ls && rg createReview'), expected: byId },
    { call: bash('cat createReview.ts; ls'), expected: other },
    { call: bash('cat a.ts | grep TODO'), expected: other },
  ];

  expect(run(cases)).toEqual(cases.map((c) => c.expected));
});

test('запрос: show, impact, who-calls в четырёх формах запуска', () => {
  const cases: Case[] = [
    {
      call: bash('bunx dmg-core show open-school/course/createReview'),
      expected: query,
    },
    {
      call: bash('bun run dmg-core impact open-school/course/createReview'),
      expected: query,
    },
    {
      call: bash(
        'node_modules/.bin/dmg-core who-calls open-school/course/createReview',
      ),
      expected: query,
    },
    {
      call: bash(
        'bun node_modules/dmg-core/src/cli/main.ts impact X platform/a.ts',
      ),
      expected: query,
    },
  ];

  expect(run(cases)).toEqual(cases.map((c) => c.expected));
});

test('не запрос: docs gen, graph, sync, git show и прочие инструменты — прочее', () => {
  const cases: Case[] = [
    { call: bash('bunx dmg-core docs gen'), expected: other },
    { call: bash('bunx dmg-core graph'), expected: other },
    { call: bash('bunx dmg-core sync'), expected: other },
    { call: bash('git show HEAD~1'), expected: other },
    {
      call: toolUse('Agent', { description: 'T1', prompt: 'docs/state' }),
      expected: other,
    },
    {
      call: toolUse('SubagentHandback', { message: 'готово' }),
      expected: other,
    },
  ];

  expect(run(cases)).toEqual(cases.map((c) => c.expected));
});

test('приоритет: запрос выше обхода', () => {
  const call = bash(
    'bunx dmg-core impact open-school/course/createReview docs/state',
  );

  expect(classifier.classify(call)).toEqual(query);
});
