// Конвертер записей реестра решений: `**P-N. Суть.** хвост` → `### P-N. Суть` и абзац-хвост.
// Вход: `<файл> --prefix P [--prefix Q …] [--write]`; без `--write` — dry-run, файл не меняется.
// Шапка файла, группы `##` и перенос записей — ручные правки, конвертер их не трогает.
// Запуск: `bun conductor/tracks/docs-tree_20261126/convert-decisions.ts <файл> --prefix D [--write]`.
// Коды: 0 — сверки сошлись, 1 — расхождение или строка, похожая на запись, 2 — ошибка аргументов.

import { readFileSync, writeFileSync } from 'node:fs';

type Args = { file: string; prefixes: string[]; write: boolean };

type Record = {
  id: string;
  line: number;
  raw: string;
  title: string;
  tail: string;
};

type Converted = { rec: Record; produced: string[] };

const USAGE = 'Вход: <файл> --prefix P [--prefix Q …] [--write]';

function parseArgs(argv: readonly string[]): Args {
  let file = '';
  let write = false;
  const prefixes: string[] = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg: string | undefined = argv[i];
    if (arg === undefined) break;
    if (arg === '--write') {
      write = true;
      continue;
    }
    if (arg === '--prefix') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--'))
        throw new Error('--prefix без значения');
      prefixes.push(value);
      i += 1;
      continue;
    }
    if (arg.startsWith('--')) throw new Error(`неизвестный флаг: ${arg}`);
    if (file) throw new Error(`лишний аргумент: ${arg}`);
    file = arg;
  }

  if (!file) throw new Error('не указан файл');
  if (prefixes.length === 0) throw new Error('не указан ни один --prefix');

  return { file, prefixes, write };
}

function escapeRe(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function idOf(match: RegExpExecArray): string {
  return `${match[1] ?? ''}-${match[2] ?? ''}`;
}

// Пробелы схлопываются, чтобы сверка не зависела от переносов и двойных пробелов.
function norm(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function main(argv: readonly string[]): number {
  const args = parseArgs(argv);

  // Длиннейший префикс идёт первым: `D-OS-7` не должен разбираться как `D`.
  const alternation = [...args.prefixes]
    .sort((a, b) => b.length - a.length)
    .map(escapeRe)
    .join('|');
  const recordRe = new RegExp(
    `^\\*\\*(${alternation})-(\\d+)\\. (.+?)\\*\\*(.*)$`,
  );
  const nearRe = new RegExp(`^\\*\\*(${alternation})-\\d+\\.`);
  const outRe = new RegExp(`^### (${alternation})-(\\d+)\\. `);

  const source = readFileSync(args.file, 'utf8').split('\n');
  const out: string[] = [];
  const converted: Converted[] = [];
  const suspicious: { line: number; text: string }[] = [];

  source.forEach((line, index) => {
    const match = recordRe.exec(line);
    if (match) {
      const prefix = match[1] ?? '';
      const number = match[2] ?? '';
      const title = match[3] ?? '';
      const tail = match[4] ?? '';
      const rec: Record = {
        id: `${prefix}-${number}`,
        line: index + 1,
        raw: line,
        title,
        tail,
      };
      const produced = [`### ${rec.id}. ${title}`];
      const rest = tail.replace(/^\s+/, '');
      if (rest.length > 0) produced.push('', rest);
      converted.push({ rec, produced });
      out.push(...produced);
      return;
    }
    // Похоже на запись, но закрывающего `**` в строке нет — разбирать руками.
    if (nearRe.test(line)) suspicious.push({ line: index + 1, text: line });
    out.push(line);
  });

  const before = converted.map((item) => item.rec.id);
  const after = out.flatMap((line) => {
    const match = outRe.exec(line);
    return match ? [idOf(match)] : [];
  });

  const report: string[] = [
    `Файл:          ${args.file}`,
    `Режим:         ${args.write ? '--write' : 'dry-run'}`,
    `Префиксы:      ${args.prefixes.join(', ')}`,
    `Записей до:    ${before.length}`,
    `Записей после: ${after.length}`,
  ];

  if (before.length === 0) {
    report.push('Записей формата `**P-N.` нет — конвертировать нечего');
    const already = source.flatMap((line) => {
      const match = outRe.exec(line);
      return match ? [idOf(match)] : [];
    });
    report.push(`Записей формата \`### P-N.\`: ${already.length}`);
    if (already.length > 0) report.push(`ID: ${already.join(', ')}`);
    if (suspicious.length > 0) report.push(...suspiciousLines(suspicious));
    console.log(report.join('\n'));
    return suspicious.length > 0 ? 1 : 0;
  }

  report.push(`ID до:    ${before.join(', ')}`);
  report.push(`ID после: ${after.join(', ')}`);

  // Сверка 1: число и список ID совпадают, порядок тот же.
  const sameOrder =
    before.length === after.length && before.every((id, i) => id === after[i]);

  // Сверка 2: строк формата `**P-N.` в результате нет.
  const leftover = out.filter((line) =>
    /^\*\*[A-Z][A-Z0-9]*(-[A-Z][A-Z0-9]*)*-\d+\./.test(line),
  );

  // Сверка 3: текст без разметки записи совпадает с исходным (пробелы схлопнуты).
  const textMismatch = converted.flatMap(({ rec, produced }) => {
    const withoutMarkup = rec.raw.replace(/^\*\*/, '').replace('**', '');
    // Снимается только разметка записи: `**` вокруг сути (по краям) и `### `.
    const heading = (produced[0] ?? '').replace(/^### /, '');
    const producedText = `${heading} ${produced.slice(1).join(' ')}`;
    return norm(withoutMarkup) === norm(producedText)
      ? []
      : [`${rec.id} (строка ${rec.line})`];
  });

  const checks: [string, boolean, string][] = [
    [
      '1. ID до = ID после, порядок тот же',
      sameOrder,
      orderDiff(before, after),
    ],
    [
      '2. строк `**P-N.` в результате нет',
      leftover.length === 0,
      leftover.map((l) => l.slice(0, 60)).join(' | '),
    ],
    [
      '3. текст без разметки записи совпадает',
      textMismatch.length === 0,
      textMismatch.join(', '),
    ],
  ];

  report.push('');
  for (const [name, ok, detail] of checks) {
    report.push(
      `Сверка ${name}: ${ok ? 'ок' : `РАСХОЖДЕНИЕ${detail ? ` — ${detail}` : ''}`}`,
    );
  }

  if (suspicious.length > 0) report.push('', ...suspiciousLines(suspicious));

  const ok = checks.every(([, passed]) => passed) && suspicious.length === 0;

  if (args.write) {
    if (ok) {
      writeFileSync(args.file, out.join('\n'), 'utf8');
      report.push('', `Записано: ${args.file}`);
    } else {
      report.push('', 'Файл не изменён: сверки не сошлись');
    }
  } else {
    report.push('', 'dry-run: файл не изменён');
  }

  console.log(report.join('\n'));
  return ok ? 0 : 1;
}

function orderDiff(
  before: readonly string[],
  after: readonly string[],
): string {
  for (let i = 0; i < Math.max(before.length, after.length); i += 1) {
    if (before[i] !== after[i])
      return `позиция ${i + 1}: до ${before[i] ?? '—'}, после ${after[i] ?? '—'}`;
  }
  return '';
}

function suspiciousLines(
  items: readonly { line: number; text: string }[],
): string[] {
  return [
    `Строки, похожие на запись без закрывающего \`**\`: ${items.length} — правка руками`,
    ...items.map((item) => `  ${item.line}: ${item.text.slice(0, 120)}`),
  ];
}

try {
  process.exit(main(process.argv.slice(2)));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  console.error(USAGE);
  process.exit(2);
}
