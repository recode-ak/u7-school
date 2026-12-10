// Общее для скриптов оркестратора трека: аргументы, дерево на коммите, прогон bun test, имена тестов.
import { cpSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Glob } from 'bun';

/** Аргументы `--ключ значение`; повтор ключа копит значения. */
export class Args {
  private readonly map = new Map<string, string[]>();

  constructor(argv: string[]) {
    for (let i = 0; i < argv.length; i++) {
      const key = argv[i] ?? '';
      if (!key.startsWith('--'))
        throw new Error(`ожидался --ключ, получено «${key}»`);
      const next = argv[i + 1];
      const value =
        next !== undefined && !next.startsWith('--') ? next : 'true';
      if (value === next) i++;
      this.map.set(key.slice(2), [
        ...(this.map.get(key.slice(2)) ?? []),
        value,
      ]);
    }
  }

  one(key: string, fallback?: string): string {
    const v = this.map.get(key)?.at(-1) ?? fallback;
    if (v === undefined) throw new Error(`нужен --${key}`);
    return v;
  }

  /** Все значения ключа; значение через запятую — несколько. */
  many(key: string, fallback: string[] = []): string[] {
    const v = this.map.get(key);
    return v ? v.flatMap((s) => s.split(',')).filter(Boolean) : fallback;
  }

  has(key: string): boolean {
    return this.map.has(key);
  }
}

export const run = (cmd: string[], cwd: string, timeoutMs = 600_000) => {
  const p = Bun.spawnSync(cmd, {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: timeoutMs,
    env: { ...process.env, CI: 'true' },
  });
  return {
    code: p.exitCode ?? -1,
    out: p.stdout.toString() + p.stderr.toString(),
  };
};

/** Рабочий каталог скриптов (копии дерева, результаты). */
export const workDir = (args: Args) => {
  const dir = args.one('work', join(tmpdir(), 'test-audit-work'));
  mkdirSync(dir, { recursive: true });
  return dir;
};

/**
 * Копия дерева на коммите — `git worktree` в рабочем каталоге с `bun install`.
 * Мутации идут только в копиях: рабочее дерево репозитория не трогается.
 */
/** Фикстуры данных вне git, нужные тестам копии. */
const FIXTURES = 'data/fixtures';

export class ScratchTree {
  private constructor(
    readonly root: string,
    readonly sha: string,
  ) {}

  static open(repo: string, dir: string, sha: string): ScratchTree {
    const full = run(['git', 'rev-parse', sha], repo).out.trim();
    if (existsSync(join(dir, '.git'))) {
      const head = run(['git', 'rev-parse', 'HEAD'], dir).out.trim();
      const dirty = run(
        ['git', 'status', '--porcelain', '--untracked-files=no'],
        dir,
      ).out.trim();
      if (dirty)
        throw new Error(
          `${dir}: копия изменена (прерванный прогон?) — удали её (git worktree remove --force ${dir})`,
        );
      // чистая копия на другом коммите — перевести (повторный прогон после коммита)
      if (
        head !== full &&
        run(['git', 'checkout', '--detach', full], dir).code !== 0
      )
        throw new Error(`${dir}: не перевести копию на ${sha}`);
    } else {
      const add = run(['git', 'worktree', 'add', '--detach', dir, full], repo);
      if (add.code !== 0)
        throw new Error(`git worktree add ${dir}: ${add.out}`);
    }
    if (!existsSync(join(dir, 'node_modules'))) {
      const inst = run(['bun', 'install', '--frozen-lockfile'], dir);
      if (inst.code !== 0) throw new Error(`bun install в ${dir}: ${inst.out}`);
    }
    // фикстуры данных не в git: без них `DataDirAudit` красит прогон без мутаций — все мутанты «убиты» ложно (Ф7)
    const fixtures = join(repo, FIXTURES);
    if (existsSync(fixtures) && !existsSync(join(dir, FIXTURES)))
      cpSync(fixtures, join(dir, FIXTURES), { recursive: true });
    return new ScratchTree(dir, full);
  }

  file(rel: string): string {
    return join(this.root, rel);
  }
}

/** Итог `bun test`: упавшие `it`; «тестов нет» — не падение. */
export class TestRun {
  private constructor(
    readonly code: number,
    readonly fails: string[],
    readonly noTests: boolean,
  ) {}

  static async exec(
    root: string,
    paths: string[],
    timeoutSec = 60,
  ): Promise<TestRun> {
    const p = Bun.spawn(
      ['timeout', String(timeoutSec), 'bun', 'test', ...paths],
      {
        cwd: root,
        stdout: 'pipe',
        stderr: 'pipe',
        env: { ...process.env, CI: 'true' },
      },
    );
    const [o, e] = await Promise.all([
      new Response(p.stdout).text(),
      new Response(p.stderr).text(),
    ]);
    const code = await p.exited;
    const text = o + e;
    const fails = text
      .split('\n')
      .filter((l) => l.startsWith('(fail)'))
      .map((l) => l.replace(/\s*\[[\d.]+ms\]$/, '').slice(7));
    return new TestRun(
      code,
      fails,
      /No tests found|0 test files matching/.test(text),
    );
  }

  get killed(): boolean {
    return this.code !== 0 && !this.noTests;
  }
}

const PLACEHOLDER = /%[sdifjop#]|\$\{[^}]*\}|\$[\w.]+/g;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Имя из отчёта (фрагмент «…» с многоточиями) ↔ строковые литералы файла теста. */
export class TestNames {
  private readonly literals: string[];

  constructor(source: string) {
    const found: string[] = [];
    const re =
      /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
    for (const m of source.matchAll(re)) {
      const raw = m[1] ?? m[2] ?? m[3] ?? '';
      if (raw.length >= 4) found.push(raw.replace(/\\(.)/g, '$1'));
    }
    this.literals = found;
  }

  /** «describe > it» — каждая часть в своём литерале. */
  has(fragment: string): boolean {
    if (
      fragment
        .split(' > ')
        .every((part) =>
          this.literals.some((lit) => TestNames.matches(part.trim(), lit)),
        )
    )
      return true;
    // «describe … it»: куски через «…» или « > » — в литералах файла по порядку
    const pieces = TestNames.norm(fragment)
      .split(/…| > /)
      .map((p) => p.trim())
      .filter((p) => p.length >= 4);
    if (pieces.length < 2) return false;
    let at = 0;
    for (const piece of pieces) {
      const k = this.literals.findIndex(
        (lit, i) => i >= at && TestNames.matches(piece, lit),
      );
      if (k < 0) return false;
      at = k;
    }
    return true;
  }

  static matches(fragment: string, literal: string): boolean {
    const frag = TestNames.norm(fragment);
    const lit = TestNames.norm(literal);
    const pieces = frag
      .split('…')
      .map((p) => p.trim())
      .filter(Boolean);
    const fragRe = new RegExp(
      pieces.map((p) => esc(p).replace(PLACEHOLDER, '.*')).join('.*'),
    );
    if (fragRe.test(lit)) return true;
    if (!PLACEHOLDER.test(lit)) return false;
    PLACEHOLDER.lastIndex = 0;
    // шаблон it.each: плейсхолдер литерала совпадает с любым значением во фрагменте
    return pieces.every(
      (piece) => piece.length < 4 || TestNames.pieceFits(piece, lit),
    );
  }

  /**
   * Шаблон it.each: кусок фрагмента — окно литерала (от слова до слова), где плейсхолдер — любое значение.
   * Окно, а не весь литерал: отчёт обрезает имя и без многоточия («название — X» из «%s — X, состояние…»).
   */
  private static pieceFits(piece: string, lit: string): boolean {
    const cuts = [
      0,
      ...[...lit.matchAll(/\s+/g)].map((m) => m.index + m[0].length),
      lit.length,
    ];
    for (const from of cuts) {
      for (const to of cuts) {
        if (to <= from) continue;
        const window = lit
          .slice(from, to)
          .trim()
          .replace(/[,.:;]+$/, '');
        if (
          window.replace(PLACEHOLDER, '').trim().length <
          Math.min(8, piece.length)
        )
          continue;
        const re = new RegExp(
          `^${window.split(PLACEHOLDER).map(esc).join('.*')}$`,
        );
        if (re.test(piece)) return true;
      }
    }
    return false;
  }

  private static norm(s: string): string {
    // кавычки внутри имени отчёты то сохраняют, то опускают
    return s
      .replace(/\.\.\./g, '…')
      .replace(/[«»“”"`]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

/** Файлы тестов дерева (рабочего или на коммите) с ленивым разбором имён. */
export class TestTree {
  private readonly cache = new Map<string, TestNames | null>();
  readonly files: string[];

  private constructor(
    private readonly read: (rel: string) => string | null,
    files: string[],
  ) {
    this.files = files;
  }

  /** `packages` — каталоги пакетов (`node_modules/dmg-core/`): их тесты тоже цель ссылок (набор `RepoContract`, образец). */
  static head(repo: string, packages: string[]): TestTree {
    const own = [...new Glob('**/*.test.ts').scanSync(repo)].filter(
      (f) => !f.includes('node_modules') && !f.startsWith('data/'),
    );
    const pkg = packages.flatMap((p) =>
      existsSync(join(repo, p))
        ? [
            ...new Glob(`${p}src/**/*.test.ts`).scanSync({
              cwd: repo,
              followSymlinks: true,
            }),
          ]
        : [],
    );
    return new TestTree(
      (rel) => {
        const p = join(repo, rel);
        return existsSync(p) ? readFileSync(p, 'utf8') : null;
      },
      [...own, ...pkg],
    );
  }

  static at(repo: string, sha: string): TestTree {
    const files = run(['git', 'ls-tree', '-r', '--name-only', sha], repo)
      .out.split('\n')
      .filter((f) => f.endsWith('.test.ts') && !f.startsWith('data/'));
    return new TestTree((rel) => {
      const r = run(['git', 'show', `${sha}:${rel}`], repo);
      return r.code === 0 ? r.out : null;
    }, files);
  }

  exists(rel: string): boolean {
    return this.files.includes(rel);
  }

  names(rel: string): TestNames | null {
    if (!this.cache.has(rel)) {
      const src = this.read(rel);
      this.cache.set(rel, src === null ? null : new TestNames(src));
    }
    return this.cache.get(rel) ?? null;
  }

  /** Файлы, где есть имя; `within` — сначала искать в этих префиксах. */
  where(fragment: string, within: string[] = []): string[] {
    const pool = within.length
      ? this.files.filter((f) => within.some((w) => f.startsWith(w)))
      : this.files;
    return pool.filter((f) => this.names(f)?.has(fragment));
  }

  /** Путь из отчёта (полный, от каталога, имя файла, имя UC) → файлы дерева. */
  resolve(ref: string, bases: string[]): string[] {
    const clean = ref.replace(/^…\//, '').replace(/:\d+$/, '');
    for (const b of ['', ...bases])
      if (this.exists(b + clean)) return [b + clean];
    if (clean.endsWith('.test.ts'))
      return this.files.filter((f) => f.endsWith(`/${clean}`));
    // имя UC/ER/Job без расширения: `approve-enrollment-request`
    return this.files.filter(
      (f) => /\/([\w-]+)\.[\w-]+\.test\.ts$/.exec(f)?.[1] === clean,
    );
  }
}

export const repoRoot = () =>
  run(['git', 'rev-parse', '--show-toplevel'], process.cwd()).out.trim();
