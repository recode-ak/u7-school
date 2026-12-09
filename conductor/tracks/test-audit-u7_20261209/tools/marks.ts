// Снятие меток полей (`F.service`, `F.sensitive`, `F.secret`) по одной: что ловит снятие — снимок `docs:gen --check` или тесты.
//
// bun conductor/tracks/test-audit-u7_20261209/tools/marks.ts [--dirs platform,backend,frontend] [--tests platform,backend,frontend] \
//   [--work <каталог копий>]
//
// Вердикт по метке:
//   снимок + тесты — тест дублирует снимок (кандидат на удаление, Б-7/урок 15 Ф4);
//   снимок        — держит снимок, тест не нужен;
//   тесты         — тест единственный страж (снимок метку не показывает) — оставить;
//   ничего        — дыра: снятие метки ничем не ловится.
// Мутации — в копии HEAD (`git worktree` в --work); рабочее дерево репозитория не меняется.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Glob } from 'bun';
import { Args, repoRoot, run, ScratchTree, TestRun, workDir } from './lib';

type Mark = {
  rel: string;
  line: number;
  kind: string;
  at: number;
  end: number;
  inner: string;
};

const args = new Args(Bun.argv.slice(2));
const repo = repoRoot();
const dirs = args.many('dirs', ['platform', 'backend', 'frontend']);
const tests = args.many('tests', ['platform', 'backend', 'frontend']);
const tree = ScratchTree.open(repo, join(workDir(args), 'marks-head'), 'HEAD');

/** Вызов `F.<метка>(…)` со скобкой-парой; `inner` — аргумент без хвостовой запятой. */
const marksIn = (rel: string): Mark[] => {
  const src = readFileSync(join(repo, rel), 'utf8');
  return [...src.matchAll(/\bF\.(service|sensitive|secret)\(/g)].flatMap(
    (m) => {
      const open = m.index + m[0].length;
      let depth = 1;
      let k = open;
      for (; k < src.length && depth > 0; k++) {
        if (src[k] === '(') depth++;
        else if (src[k] === ')') depth--;
      }
      if (depth !== 0) return [];
      const inner = src
        .slice(open, k - 1)
        .trim()
        .replace(/,$/, '');
      return [
        {
          rel,
          line: src.slice(0, m.index).split('\n').length,
          kind: m[1] ?? '',
          at: m.index,
          end: k,
          inner,
        },
      ];
    },
  );
};

const files = dirs
  .flatMap((d) => [...new Glob(`${d}/**/*.ts`).scanSync(repo)])
  .filter((f) => !f.includes('node_modules') && !f.endsWith('.test.ts'));
const marks = files.flatMap(marksIn);
console.log(`меток: ${marks.length}`);

const baseline = run(['bun', 'run', 'docs:gen', '--check'], tree.root);
if (baseline.code !== 0)
  throw new Error(`docs:gen --check красный до мутаций:\n${baseline.out}`);

const verdicts: string[] = [];
const tally = new Map<string, number>();
for (const mark of marks) {
  const file = tree.file(mark.rel);
  const original = readFileSync(file, 'utf8');
  try {
    writeFileSync(
      file,
      original.slice(0, mark.at) + mark.inner + original.slice(mark.end),
    );
    const snapshot =
      run(['bun', 'run', 'docs:gen', '--check'], tree.root).code !== 0;
    const t = await TestRun.exec(
      tree.root,
      tests.map((d) => `./${d}`),
      120,
    );
    const verdict =
      snapshot && t.killed
        ? 'снимок + тесты'
        : snapshot
          ? 'снимок'
          : t.killed
            ? 'тесты'
            : 'ничего';
    const line = `${mark.rel}:${mark.line} F.${mark.kind} — ${verdict}${t.fails.length ? `\n  тесты: ${t.fails.join(' | ')}` : ''}`;
    verdicts.push(line);
    tally.set(verdict, (tally.get(verdict) ?? 0) + 1);
    console.log(line);
  } finally {
    writeFileSync(file, original);
  }
}
console.log(`\n${[...tally].map(([v, n]) => `${v}: ${n}`).join(', ')}`);
