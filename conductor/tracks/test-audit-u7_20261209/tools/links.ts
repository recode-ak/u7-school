// Сверка ссылок «где покрыто», «Падает после» и «Якорей» с деревом.
//
// bun conductor/tracks/test-audit-u7_20261209/tools/links.ts --base <sha начала фазы> --section Ф5 \
//   [--summary <summary.md>] [--report 'inventory/f5/decisions-*.md'] [--dirs backend,platform/domain] [--verbose]
//
// Ошибка (код 1) — ссылка на файл или `it`, которые есть на базе фазы и удалены в фазе (любая строка summary.md и отчётов,
// в том числе прошлых фаз). Предупреждение — имя не найдено ни на HEAD, ни на базе (опечатка, сокращение, вне репо);
// печатаются только для строк своей фазы (`### <section>` в summary.md, отчёты `--report`) и для «Якорей».
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Glob } from 'bun';
import { Args, repoRoot, TestTree } from './lib';

type Row = {
  doc: string;
  line: number;
  cells: string[];
  refCols: number[];
  own: boolean;
  bases: string[];
};
type Token = { kind: 'path' | 'name'; text: string; ack: boolean };

const args = new Args(Bun.argv.slice(2));
const repo = repoRoot();
const track = dirname(import.meta.dir);
const base = args.one('base');
const section = args.one('section');
const summary = args.one('summary', join(track, 'summary.md'));
const reports = args
  .many('report')
  .flatMap((g) => [...new Glob(g).scanSync({ cwd: track, absolute: true })]);
const dirs = args
  .many('dirs', ['backend', 'platform/domain'])
  .map((d) => d.replace(/\/?$/, '/'));
const prefixes = [...dirs, 'platform/domain/src/'];
const MIN_NAME = 10;
const NOT_NAME =
  /(мутаци|мутант|ловит|роняет|таблиц|проводк|строки|§|см\.)[^«]*$/;
const ACK = /^[^«|]*?(удал[её]н|(?<![а-яё])нет(?![а-яё]))/i;
const PACKAGES = ['node_modules/dmg-core/', 'node_modules/dmg-ui/'];

/** Разбор таблиц markdown: колонки ссылок — по заголовку. */
function tableRows(
  doc: string,
  own: (heading: string) => boolean,
  anchorsOwn: boolean,
): Row[] {
  const lines = readFileSync(doc, 'utf8').split('\n');
  const out: Row[] = [];
  let heading = '';
  let refCols: number[] = [];
  let bases: string[] = [];
  let anchors = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i] ?? '';
    if (l.startsWith('#')) {
      heading = l;
      anchors = /^## Якоря/.test(l);
      bases = [];
      refCols = [];
      continue;
    }
    const from = /Пути — от `([^`]+)`/.exec(l);
    if (from) bases = [(from[1] ?? '').replace(/\/?$/, '/')];
    if (!l.startsWith('|')) continue;
    const cells = l.split('|').slice(1, -1);
    if (lines[i + 1]?.startsWith('|---')) {
      // заголовок таблицы
      refCols = anchors
        ? [0]
        : cells.flatMap((c, k) =>
            /Где покрыто|Падает после/.test(c) ? [k] : [],
          );
      i++;
      continue;
    }
    if (!refCols.length) continue;
    out.push({
      doc,
      line: i + 1,
      cells,
      refCols,
      own: anchors ? anchorsOwn : own(heading),
      bases,
    });
  }
  return out;
}

/**
 * Пути в `…` и имена в «…» (с вложенными кавычками) по порядку.
 * `ack` — рядом сказано, что ссылка удалена или её нет («… удалён», «… нет»): удаление отмечено, не ошибка.
 */
const tokens = (cell: string): Token[] => {
  const out: Token[] = [];
  let depth = 0;
  let start = -1;
  let tick = -1;
  let lastEnd = -1;
  let lastSkipped = false;
  for (let k = 0; k < cell.length; k++) {
    const c = cell[k];
    if (depth === 0 && c === '`') {
      if (tick < 0) tick = k + 1;
      else {
        out.push({
          kind: 'path',
          text: cell.slice(tick, k),
          ack: ACK.test(cell.slice(k + 1)),
        });
        tick = -1;
      }
    } else if (tick < 0 && c === '«') {
      if (depth++ === 0) start = k + 1;
    } else if (tick < 0 && c === '»' && depth > 0 && --depth === 0) {
      // «…» после слов о мутации или строках набора — не имя теста; продолжение списка («а», «б») — как первый
      const gap = cell.slice(lastEnd + 1, start - 1);
      const skipped: boolean =
        lastEnd >= 0 && /^\s*[,/]\s*$/.test(gap)
          ? lastSkipped
          : NOT_NAME.test(cell.slice(Math.max(0, start - 25), start - 1));
      if (!skipped)
        out.push({
          kind: 'name',
          text: cell.slice(start, k),
          ack: ACK.test(cell.slice(k + 1)),
        });
      lastEnd = k;
      lastSkipped = skipped;
    }
  }
  return out;
};

const isFileRef = (t: string) =>
  /^[\w.…/{}<>-]+\.(test\.ts|ts|md)(:\d+)?$/.test(t) && !/[{}<>]/.test(t);

class Checker {
  readonly errors: string[] = [];
  readonly warns: string[] = [];
  readonly acked: string[] = [];
  checked = 0;
  private readonly head = TestTree.head(repo, PACKAGES);
  private readonly old = TestTree.at(repo, base);

  row(r: Row): void {
    const where = `${r.doc.replace(`${repo}/`, '')}:${r.line}`;
    const bases = [...r.bases, ...prefixes];
    // ссылка «тот же UC-файл»: контекст строки — файл из первой колонки
    const own = tokens(r.cells[0] ?? '').filter((t) => t.kind === 'path');
    const firstCtx = own.flatMap((t) =>
      r.refCols.includes(0) ? [] : this.head.resolve(t.text, bases),
    );
    for (const col of r.refCols) {
      let ctx = firstCtx;
      let oldCtx = own.flatMap((t) => this.old.resolve(t.text, bases));
      for (const t of tokens(r.cells[col] ?? '')) {
        if (t.kind === 'path') {
          if (!isFileRef(t.text)) continue;
          const clean = t.text.replace(/:\d+$/, '').replace(/^…(?!\/)/, '…/');
          // файл пакета (`dmg-core` `src/…`) — вне дерева проекта
          if (PACKAGES.some((p) => existsSync(join(repo, p, clean)))) continue;
          if (!clean.endsWith('.test.ts')) {
            if (
              clean.includes('/') &&
              !clean.startsWith('…') &&
              !existsSync(join(repo, clean)) &&
              !existsSync(join(track, clean))
            ) {
              const was = this.old.exists(clean) || this.gitHas(clean);
              this.report(
                r,
                was,
                t.ack,
                `${where}: нет файла ${clean}${was ? ' (удалён в фазе)' : ''}`,
              );
            }
            continue;
          }
          this.checked++;
          const found = this.head.resolve(clean, bases);
          if (found.length) {
            ctx = found;
            oldCtx = this.old.resolve(clean, bases);
            continue;
          }
          const was = this.old.resolve(clean, bases);
          this.report(
            r,
            was.length > 0,
            t.ack,
            `${where}: нет файла ${clean}${was.length ? ` (удалён в фазе: ${was.join(', ')})` : ''}`,
          );
          ctx = [];
          oldCtx = was;
          continue;
        }
        const name = t.text.trim();
        if (name.replace(/…/g, '').length < MIN_NAME) continue;
        this.checked++;
        if (ctx.some((f) => this.head.names(f)?.has(name))) continue;
        if (this.head.where(name, dirs).length || this.head.where(name).length)
          continue;
        const oldIn = oldCtx.filter((f) => this.old.names(f)?.has(name));
        const oldAny = oldIn.length ? oldIn : this.old.where(name, dirs);
        const ctxNote = ctx.length ? ` в ${ctx.join(', ')}` : '';
        this.report(
          r,
          oldAny.length > 0,
          t.ack,
          `${where}: нет «${name}»${ctxNote}${oldAny.length ? ` (удалён в фазе, был в ${oldAny.join(', ')})` : ''}`,
        );
      }
    }
  }

  private gitHas(rel: string): boolean {
    return (
      spawnSync('git', ['cat-file', '-e', `${base}:${rel}`], { cwd: repo })
        .status === 0
    );
  }

  private report(
    r: Row,
    deletedInPhase: boolean,
    ack: boolean,
    text: string,
  ): void {
    if (deletedInPhase && ack) this.acked.push(text);
    else if (deletedInPhase) this.errors.push(text);
    else if (r.own && !ack) this.warns.push(text);
  }
}

const own = (h: string) => h.startsWith(`### ${section} `);
const rows = [
  ...tableRows(summary, own, true),
  ...reports.flatMap((rep) => tableRows(rep, () => true, true)),
];
const checker = new Checker();
for (const r of rows) checker.row(r);

console.log(
  `строк: ${rows.length} (своей фазы ${rows.filter((r) => r.own).length}), ссылок проверено: ${checker.checked}`,
);
console.log(
  `\nОшибки — ссылка на удалённое в фазе (${checker.errors.length}):\n${checker.errors.join('\n') || '—'}`,
);
console.log(
  `\nУдаление отмечено рядом со ссылкой — проверить глазами (${checker.acked.length}):\n${checker.acked.join('\n') || '—'}`,
);
console.log(
  `\nНе найдено ни на HEAD, ни на базе — строки фазы ${section} и «Якоря» (${checker.warns.length}):\n${checker.warns.join('\n') || '—'}`,
);
process.exit(checker.errors.length ? 1 : 0);
