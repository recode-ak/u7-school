// Дифференциальные мутации прод-кода модулей фазы: мутант, которого тесты HEAD не роняют, прогоняется на тестах базы фазы.
// Убит на базе — потерянная защита (удалённый или ослабленный в фазе тест её давал). Жив и там — дыра, которая была и до фазы.
//
// bun conductor/tracks/test-audit-u7_20261209/tools/diff-mutants.ts --base <sha начала фазы> \
//   --modules stream,course,user,peer-review,questionnaire,wish,dossier [--layers backend/{m}/src,platform/domain/src/{m}] \
//   [--work <каталог копий>] [--jobs 4] [--only <подстрока пути>] [--dry]
//
// Копии дерева HEAD и базы — `git worktree` в --work (по паре на поток); рабочее дерево репозитория не меняется.
// Прогон мутанта — `bun test` по каталогам слоёв модуля; на базе — плюс тесты, удалённые в фазе вне этих каталогов.
// Итог — <work>/diff-mutants.jsonl (каждый выживший на HEAD) и сводка в stdout.
import {
  appendFileSync,
  existsSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { Glob } from 'bun';
import { Args, repoRoot, run, ScratchTree, TestRun, workDir } from './lib';

type Op = { name: string; apply: (line: string) => string | undefined };
type Mutant = {
  module: string;
  rel: string;
  line: number;
  op: string;
  src: string;
  next: string;
};
type Verdict = Mutant & {
  base: 'убит' | 'жив' | 'нет строки';
  fails: string[];
};

const args = new Args(Bun.argv.slice(2));
const repo = repoRoot();
const base = args.one('base');
const modules = args.many('modules');
const layers = args.many('layers', [
  'backend/{m}/src',
  'platform/domain/src/{m}',
]);
const jobs = Number(args.one('jobs', '4'));
const only = args.one('only', '');
const work = workDir(args);
const out = join(work, 'diff-mutants.jsonl');

const rep = (name: string, from: string | RegExp, to: string): Op => ({
  name,
  apply: (line) => {
    const next = line.replace(from, () => to);
    return next === line ? undefined : next;
  },
});

/** Операторы: снятие записи и стража, смена сравнения, логики, границы, значения по умолчанию. */
const OPS: Op[] = [
  {
    name: 'без delete',
    apply: (l) => (/^\s*delete [\w.?[\]]+;$/.test(l) ? '' : undefined),
  },
  {
    name: 'без присваивания поля',
    apply: (l) =>
      /^\s*(draft|this)\.[\w.]+ = [^;]*;$/.test(l) ? '' : undefined,
  },
  {
    name: 'без push',
    apply: (l) => (/^\s*[\w.]+\.push\([^;]*\);$/.test(l) ? '' : undefined),
  },
  {
    name: 'без стража',
    apply: (l) =>
      /^\s*if \(.*\) (return\b.*|continue|break);$/.test(l) ? '' : undefined,
  },
  {
    name: '?? → правый',
    apply: (l) => {
      const m = /^(.*?)([\w.?]+(?:\(\))?) \?\? ([^;,)]+)(.*)$/.exec(l);
      return m ? `${m[1]}${m[3]}${m[4]}` : undefined;
    },
  },
  {
    name: 'тернар наоборот',
    apply: (l) => {
      const m = /^(.*) \? ([^:?]+) : ([^;,]+)([;,]?)$/.exec(l);
      return m ? `${m[1]} ? ${m[3]} : ${m[2]}${m[4]}` : undefined;
    },
  },
  rep('=== → !==', '===', '!=='),
  rep('!== → ===', '!==', '==='),
  rep('&& → ||', ' && ', ' || '),
  rep('|| → &&', ' || ', ' && '),
  rep('< → <=', ' < ', ' <= '),
  rep('<= → <', ' <= ', ' < '),
  rep('> → >=', ' > ', ' >= '),
  rep('>= → >', ' >= ', ' > '),
  rep('!x → x', /!(?=[a-zA-Z_(])/, ''),
  rep('+ → -', ' + ', ' - '),
  rep('- → +', ' - ', ' + '),
  rep('some → every', '.some(', '.every('),
  rep('every → some', '.every(', '.some('),
  rep('max → min', 'Math.max', 'Math.min'),
  rep('min → max', 'Math.min', 'Math.max'),
  rep('true → false', /\btrue\b/, 'false'),
  rep('false → true', /\bfalse\b/, 'true'),
];

/** Строки без поведения: комментарии, импорты, типы, тексты Def. */
const inert = (line: string) => {
  const t = line.trim();
  return (
    t === '' ||
    /^(\*|\/\/|\/\*|import |export type |type |} from |interface )/.test(t) ||
    /^(label|description|denyMessage|name|title|summary|text):/.test(t)
  );
};

const prodFiles = (m: string) =>
  layers
    .map((l) => l.replace('{m}', m))
    .filter((dir) => existsSync(join(repo, dir)))
    .flatMap((dir) => [...new Glob(`${dir}/**/*.ts`).scanSync(repo)])
    .filter(
      (f) => !/\.test\.ts$|fixture|\/testing\//.test(f) && f.includes(only),
    );

const testDirs = (m: string) =>
  layers
    .map((l) => l.replace('{m}', m).replace(/\/src$/, ''))
    .filter((d) => existsSync(join(repo, d)));

/** Тесты, удалённые в фазе вне каталогов модулей (перенос, слияние): база гоняет и их. */
const movedAway = run(
  ['git', 'diff', '--name-only', '--diff-filter=D', `${base}..HEAD`],
  repo,
)
  .out.split('\n')
  .filter((f) => f.endsWith('.test.ts'));

const mutants = (m: string): Mutant[] =>
  prodFiles(m).flatMap((rel) => {
    const lines = readFileSync(join(repo, rel), 'utf8').split('\n');
    return lines.flatMap((src, i) =>
      inert(src)
        ? []
        : OPS.flatMap((op) => {
            const next = op.apply(src);
            return next === undefined
              ? []
              : [{ module: m, rel, line: i + 1, op: op.name, src, next }];
          }),
    );
  });

/** Мутант на копии: подменить строку, прогнать, вернуть файл. */
class Bench {
  constructor(
    private readonly tree: ScratchTree,
    private readonly extra: (m: string) => string[],
  ) {}

  async try(mut: Mutant, lineIndex: number): Promise<TestRun | 'нет строки'> {
    const file = this.tree.file(mut.rel);
    if (!existsSync(file)) return 'нет строки';
    const original = readFileSync(file, 'utf8');
    const lines = original.split('\n');
    const k = lineIndex >= 0 ? lineIndex : this.locate(lines, mut);
    if (k < 0) return 'нет строки';
    lines[k] = mut.next;
    try {
      writeFileSync(file, lines.join('\n'));
      const dirs = [...testDirs(mut.module), ...this.extra(mut.module)].filter(
        (d) => existsSync(this.tree.file(d)),
      );
      return await TestRun.exec(
        this.tree.root,
        dirs.map((d) => `./${d}`),
      );
    } finally {
      writeFileSync(file, original);
    }
  }

  /** Та же строка в файле базы: совпадение соседей решает между повторами, затем — ближайшая по номеру. */
  private locate(lines: string[], mut: Mutant): number {
    const head = readFileSync(join(repo, mut.rel), 'utf8').split('\n');
    const i = mut.line - 1;
    const cands = lines.flatMap((l, k) => (l === mut.src ? [k] : []));
    const ctx = cands.filter(
      (k) => lines[k - 1] === head[i - 1] && lines[k + 1] === head[i + 1],
    );
    return (
      (ctx.length ? ctx : cands).sort(
        (a, b) => Math.abs(a - i) - Math.abs(b - i),
      )[0] ?? -1
    );
  }
}

const all = modules.flatMap(mutants);
console.log(
  `мутантов: ${all.length} (${modules.map((m) => `${m} ${all.filter((x) => x.module === m).length}`).join(', ')})`,
);
if (args.has('dry')) process.exit(0);

writeFileSync(out, '');
const queue = [...all];
let done = 0;
const verdicts: Verdict[] = [];
const worker = async (k: number) => {
  const head = new Bench(
    ScratchTree.open(repo, join(work, `head-${k}`), 'HEAD'),
    () => [],
  );
  const old = new Bench(
    ScratchTree.open(repo, join(work, `base-${k}`), base),
    () => movedAway,
  );
  for (let mut = queue.shift(); mut; mut = queue.shift()) {
    const now = await head.try(mut, mut.line - 1);
    if (++done % 100 === 0) console.log(`… ${done}/${all.length}`);
    if (now === 'нет строки' || now.killed) continue;
    const was = await old.try(mut, -1);
    const v: Verdict =
      was === 'нет строки'
        ? { ...mut, base: 'нет строки', fails: [] }
        : {
            ...mut,
            base: was.killed ? 'убит' : 'жив',
            fails: was.fails.slice(0, 8),
          };
    verdicts.push(v);
    appendFileSync(out, `${JSON.stringify(v)}\n`);
  }
};
// потоки: у каждого своя пара копий — мутант одного не виден прогону другого
await Promise.all(Array.from({ length: jobs }, (_, k) => worker(k)));

const lost = verdicts.filter((v) => v.base === 'убит');
console.log(
  `\nвыжили на HEAD: ${verdicts.length}; из них убиты на базе (потерянная защита): ${lost.length}; живы и на базе: ${verdicts.filter((v) => v.base === 'жив').length}; строки нет на базе: ${verdicts.filter((v) => v.base === 'нет строки').length}`,
);
for (const v of lost)
  console.log(
    `\n${v.rel}:${v.line} [${v.op}] ${v.src.trim()}\n  на базе падают: ${v.fails.join(' | ')}`,
  );
console.log(`\nподробно: ${out}`);
