import { describe, expect, it } from 'bun:test';
import { DocLinkChecker } from './doc-links';

// Проверка ссылок документов на файлах в памяти: относительные ссылки Markdown
// и пути репо в обратных кавычках; существование — множество путей.

const file = (path: string, text: string) => ({ path, text });

const EXISTING = new Set([
  'docs/a.md',
  'docs/guides/b.md',
  'docs/guides',
  'conductor/tracks/t/spec.md',
  'process/x.md',
  'scripts/tool.ts',
  'AGENTS.md',
]);

const check = (...files: { path: string; text: string }[]) =>
  new DocLinkChecker((path) => EXISTING.has(path)).check(files);

describe('DocLinkChecker: ссылки Markdown', () => {
  it('целая ссылка и ссылка с якорем и запросом — без нарушений', () => {
    const text = '[a](./guides/b.md) [b](a.md#top) [c](a.md?x=1#y)';

    expect(check(file('docs/index.md', text))).toEqual([]);
  });

  it('битая ссылка — нарушение с файлом, строкой и разрешённым путём', () => {
    const lines = check(file('docs/index.md', 'текст\n[a](missing.md#top)'));

    expect(lines).toHaveLength(1);
    expect(lines[0]).toStartWith('docs/index.md:2: docs/missing.md — ');
  });

  it('ссылка вверх по каталогам разрешается от каталога файла', () => {
    expect(check(file('docs/guides/c.md', '[a](../a.md)'))).toEqual([]);
    expect(check(file('docs/guides/c.md', '[a](../../a.md)'))).toHaveLength(1);
  });

  it('внешние и чистые якоря пропускаются', () => {
    const text =
      '[a](https://x.kz/p) [b](http://x.kz) [c](mailto:a@b.kz) [d](#anchor) [e](slices/…)';

    expect(check(file('docs/index.md', text))).toEqual([]);
  });

  it('определение [id]: цель проверяется', () => {
    const lines = check(file('docs/index.md', '[ok]: a.md\n[bad]: nope.md'));

    expect(lines).toHaveLength(1);
    expect(lines[0]).toStartWith('docs/index.md:2: docs/nope.md');
  });

  it('сноска [^1]: текст — не определение ссылки', () => {
    expect(check(file('docs/index.md', '[^1]: Пояснение к тексту'))).toEqual(
      [],
    );
  });

  it('%-коды в цели ссылки декодируются перед проверкой', () => {
    const known = new DocLinkChecker((p) => p === 'docs/my file.md');

    expect(known.check([file('docs/index.md', '[a](my%20file.md)')])).toEqual(
      [],
    );
  });

  it('ограда задаёт символ и длину: короткая и чужая ограда не закрывают блок', () => {
    const text = [
      '````md',
      '```',
      '[a](missing.md)',
      '~~~~',
      '````',
      '[b](gone.md)',
    ].join('\n');
    const lines = check(file('docs/index.md', text));

    expect(lines).toHaveLength(1);
    expect(lines[0]).toStartWith('docs/index.md:6: ');
  });

  it('ограда с отступом пункта списка открывает блок кода', () => {
    const text =
      '1.  Шаблон:\n        ```md\n        [a](missing.md)\n        ```\n[b](gone.md)';
    const lines = check(file('docs/index.md', text));

    expect(lines).toHaveLength(1);
    expect(lines[0]).toStartWith('docs/index.md:5: ');
  });

  it('блок кода ``` не проверяется', () => {
    const text = '```md\n[a](missing.md)\n`docs/missing.md`\n```\n[b](gone.md)';
    const lines = check(file('docs/index.md', text));

    expect(lines).toHaveLength(1);
    expect(lines[0]).toStartWith('docs/index.md:5: ');
  });
});

describe('DocLinkChecker: пути в обратных кавычках', () => {
  it('существующий путь, каталог с / и ./ — без нарушений', () => {
    const text = '`docs/a.md` `docs/guides/` `./scripts/tool.ts` `AGENTS.md`';

    expect(check(file('docs/index.md', text))).toEqual([]);
  });

  it('несуществующий путь — нарушение, путь от корня репо', () => {
    const lines = check(file('docs/index.md', '\n`docs/missing.md`'));

    expect(lines).toHaveLength(1);
    expect(lines[0]).toStartWith('docs/index.md:2: docs/missing.md — ');
  });

  it('NN — только отдельная заглушка, не часть слова', () => {
    const text = '`docs/D-NN.md` `docs/NN.md` `docs/PLANNING.md`';
    const lines = check(file('docs/index.md', text));

    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('docs/PLANNING.md');
  });

  it('суффикс :строка:колонка отрезается целиком', () => {
    expect(check(file('docs/index.md', '`scripts/tool.ts:12:5`'))).toEqual([]);
  });

  it('суффиксы :строка, :строка-строка и #якорь отрезаются', () => {
    const text =
      '`scripts/tool.ts:12` `scripts/tool.ts:3-9` `docs/a.md#top` `scripts/tool.ts:5,7-9`';

    expect(check(file('docs/index.md', text))).toEqual([]);
  });

  it('команды, шаблоны, заглушки и не-пути пропускаются', () => {
    const text = [
      '`bun run docs/missing.md`',
      '`docs/*.md`',
      '`docs/<имя>.md`',
      '`docs/{a,b}.md`',
      '`docs/NN-x.md`',
      '`docs/XXX.md`',
      '`docs/…`',
      '`foo/bar.md`',
      '`README.md`',
    ].join('\n');
    const lines = check(file('docs/index.md', text));

    // README.md — корневой файл, его нет в множестве
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain('README.md');
  });

  it('все корни репо из регулярки распознаются, чужой каталог — нет', () => {
    const roots = [
      'conductor',
      'docs',
      'process',
      'roadmap',
      'scripts',
      'platform',
      'runners',
      'frontend',
      'backend',
      '.agents-core',
      '.pi',
      '.dmg',
      '.claude',
    ];
    const text = roots.map((r) => `\`${r}/z.md\``).join(' ');

    expect(check(file('docs/index.md', text))).toHaveLength(roots.length);
    expect(check(file('docs/index.md', '`other/z.md`'))).toEqual([]);
  });

  it('белый список пропускает записи и всё внутри них', () => {
    const text =
      '`conductor/process/kinship.md` `conductor/process/workflow.md` `conductor/code_styleguides/x.md` `data/db.json` `data/`';

    expect(check(file('docs/index.md', text))).toEqual([]);
  });
});

describe('DocLinkChecker: история — только относительные ссылки', () => {
  it('путь в кавычках в conductor/tracks не проверяется, ссылка — проверяется', () => {
    const text = '`docs/missing.md`\n[a](missing.md)\n[ok](spec.md)';
    const lines = check(file('conductor/tracks/t/plan.md', text));

    expect(lines).toHaveLength(1);
    expect(lines[0]).toStartWith('conductor/tracks/t/plan.md:2: ');
  });

  it.each(['docs/decisions.md', 'docs/research/r.md', 'roadmap/debt/code.md'])(
    '%s: пути в кавычках — на момент записи или план, не проверяются',
    (path) => {
      const lines = check(file(path, '`platform/core/x.ts`\n[a](missing.md)'));

      expect(lines).toHaveLength(1);
      expect(lines[0]).toStartWith(`${path}:2: `);
    },
  );
});

describe('DocLinkChecker.isChecked', () => {
  it.each([
    'docs/index.md',
    'llms.txt',
    'docs/llms.txt',
    '.claude/skills/x/SKILL.md',
    '.agents-core/roles/own.md',
  ])('%s — проверяется', (path) => {
    expect(DocLinkChecker.isChecked(path)).toBe(true);
  });

  it.each([
    'conductor/archive/t/spec.md',
    'docs/state/index.md',
    '.claude/agents/role.md',
    '.pi/agents/role.md',
    '.agents-core/roles/dmg-reviewer.md',
    '.pi/skills/dmg-ui/SKILL.md',
    'CHANGELOG.md',
    'scripts/tool.ts',
  ])('%s — не проверяется', (path) => {
    expect(DocLinkChecker.isChecked(path)).toBe(false);
  });
});
