/**
 * Проверка ссылок документов: относительные ссылки Markdown и пути репо в
 * обратных кавычках. `dmg-core docs --check` видит только ссылки документов,
 * достижимых от входов; этот сканер ловит и недостижимые файлы,
 * и пути в кавычках. Якоря не проверяются. Запуск — `bun run docs:links`.
 * @see ./doc-links.test.ts
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import type { DocFile } from './doc-links.types';

/** Ссылка `](цель)`; необязательный заголовок после пробела отбрасывается. */
const INLINE_LINK = /\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
/** Определение `[id]: цель` в начале строки; сноска `[^id]:` — не ссылка. */
const REF_LINK = /^\s{0,3}\[(?!\^)[^\]]+\]:\s*<?([^\s>]+)>?/;
const CODE_SPAN = /`([^`\n]+)`/g;
const EXTERNAL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;
const REPO_ROOTS =
  /^(?:docs|roadmap|scripts|platform|runners|frontend|backend|\.dmg|conductor|process|\.agents-core|\.claude|\.pi)\//;
/**
 * Каталоги старого процесса, удалённые 2026-12-12 (тег `v0.17.2`): имя каталога
 * в тексте — описание перехода, путь внутрь — битая ссылка.
 */
const REMOVED_ROOTS = new Set([
  'conductor',
  'process',
  '.agents-core',
  '.claude',
  '.pi',
]);
const ROOT_FILES = new Set([
  'AGENTS.md',
  'README.md',
  'llms.txt',
  'CHANGELOG.md',
  'package.json',
]);
/** Шаблоны и заглушки вместо реального пути; NN и XXX — отдельным токеном. */
const TEMPLATE = /[*<>{}…]|(?<![A-Za-z0-9])(?:NN|XXX)(?![A-Za-z0-9])/;
/** Суффикс `:строка`, `:строка-строка`, `:строка:колонка`. */
const LINE_SUFFIX = /(?::\d+(?:[-,]\d+)*)+$/;
/** Ограда блока кода; отступ любой — блоки бывают внутри пунктов списка. */
const FENCE = /^\s*(`{3,}|~{3,})/;
/**
 * История и планы: пути в кавычках — состояние на момент записи (треки, работы `work/`, реестр
 * решений, разовые отчёты) или будущее (`roadmap/`); проверяются только ссылки.
 */
const HISTORY = /^(work\/|docs\/decisions\.md$|docs\/research\/|roadmap\/)/;

export class DocLinkChecker {
  /** Пути, которые репо не содержит; префикс → причина. */
  static readonly ALLOWED: Readonly<Record<string, string>> = {
    'data/': 'данные проекта вне git',
  };

  /**
   * Файлы под проверку: `*.md` и `llms.txt` без архива, производных, данных,
   * скачанного w3school и доставленных из пакетов `dmg-*` (там `docs/` —
   * документация пакета).
   */
  static isChecked(path: string): boolean {
    return (
      /(\.md$|(^|\/)llms\.txt$)/.test(path) &&
      !/^(node_modules\/|data\/|authoring\/w3school\/|docs\/state\/)/.test(
        path,
      ) &&
      path !== 'CHANGELOG.md'
    );
  }

  /** @param exists — путь от корня репо существует (файл или каталог). */
  constructor(private readonly exists: (path: string) => boolean) {}

  /** Строки нарушений `<файл>:<строка>: <путь> — <причина>`. */
  check(files: readonly DocFile[]): string[] {
    return files.flatMap((file) => this.fileLines(file));
  }

  private fileLines(file: DocFile): string[] {
    const quoted = !HISTORY.test(file.path);
    const lines: string[] = [];
    let fence: string | null = null;
    file.text.split('\n').forEach((text, i) => {
      const mark = FENCE.exec(text)?.[1];
      if (mark !== undefined) {
        if (fence === null) fence = mark;
        else if (mark[0] === fence[0] && mark.length >= fence.length) {
          fence = null;
        }
        return;
      }
      if (fence !== null) return;
      const spans = [...text.matchAll(CODE_SPAN)].map((m) => m[1] ?? '');
      const prose = text.replace(CODE_SPAN, (m) => ' '.repeat(m.length));
      const found = [
        ...this.links(file.path, prose),
        ...(quoted ? this.quotes(spans) : []),
      ];
      for (const path of found) {
        lines.push(`${file.path}:${i + 1}: ${path} — путь не найден`);
      }
    });
    return lines;
  }

  /** Разрешённые пути битых относительных ссылок строки. */
  private links(from: string, text: string): string[] {
    const targets = [...text.matchAll(INLINE_LINK)].map((m) => m[1] ?? '');
    const ref = REF_LINK.exec(text)?.[1];
    if (ref !== undefined) targets.push(ref);
    return targets.flatMap((target) => {
      if (EXTERNAL.test(target) || target.startsWith('#')) return [];
      if (TEMPLATE.test(target)) return [];
      const rel = DocLinkChecker.decode(target.replace(/[#?].*$/, ''));
      if (rel === '') return [];
      const path = posix.normalize(posix.join(dirname(from), rel));
      return this.missing(path) ? [path] : [];
    });
  }

  /** Битые пути репо среди содержимого обратных кавычек. */
  private quotes(spans: readonly string[]): string[] {
    return spans.flatMap((span) => {
      if (/\s/.test(span) || TEMPLATE.test(span)) return [];
      const path = posix.normalize(
        span
          .replace(/^\.\//, '')
          .replace(/[#].*$/, '')
          .replace(LINE_SUFFIX, ''),
      );
      const isPath = REPO_ROOTS.test(path) || ROOT_FILES.has(path);
      return isPath && this.missing(path) ? [path] : [];
    });
  }

  /** Декодирует %-коды; нераспознаваемая последовательность остаётся как есть. */
  private static decode(target: string): string {
    try {
      return decodeURIComponent(target);
    } catch {
      return target;
    }
  }

  private missing(path: string): boolean {
    const bare = path.replace(/\/$/, '');
    if (REMOVED_ROOTS.has(bare)) return false;
    const allowed = Object.keys(DocLinkChecker.ALLOWED).some((prefix) => {
      const base = prefix.replace(/\/$/, '');
      return bare === base || bare.startsWith(`${base}/`);
    });
    return !allowed && !this.exists(bare);
  }
}

if (import.meta.main) {
  const listed = Bun.spawnSync(
    ['git', 'ls-files', '--cached', '--others', '--exclude-standard'],
    { cwd: process.cwd() },
  );
  if (listed.exitCode !== 0) {
    console.error(`git ls-files упал: ${listed.stderr.toString()}`);
    process.exit(1);
  }
  const files = listed.stdout
    .toString()
    .split('\n')
    .filter(
      (path) =>
        path !== '' && DocLinkChecker.isChecked(path) && existsSync(path),
    )
    .map((path) => ({ path, text: readFileSync(path, 'utf8') }));
  const lines = new DocLinkChecker((path) => existsSync(path)).check(files);
  for (const line of lines) console.error(line);
  console.log(
    lines.length === 0
      ? `Ссылки документов: ${files.length} файлов, нарушений нет`
      : `Ссылки документов: нарушений ${lines.length} в ${files.length} файлах`,
  );
  if (lines.length > 0) process.exit(1);
}
