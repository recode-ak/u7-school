// Цена вариантов A/B по транскриптам Claude Code: токены (дедуп по message.id) и активное время.
// bun cost.ts <каталог проекта> [до ISO-времени]
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (dir === undefined)
  throw new Error(
    'Укажи каталог проекта: bun transcript-cost.ts <каталог> [до ISO-времени]',
  );
const until = process.argv[3] ? Date.parse(process.argv[3]) : Infinity;
const GAP = 3 * 60_000; // перерыв длиннее 3 мин не считается активным временем

type Row = {
  file: string;
  label: string;
  model: Set<string>;
  inp: number;
  cw: number;
  cr: number;
  out: number;
  first: number;
  last: number;
  active: number;
  msgs: number;
};

function scan(file: string, label: string): Row {
  const r: Row = {
    file,
    label,
    model: new Set(),
    inp: 0,
    cw: 0,
    cr: 0,
    out: 0,
    first: Infinity,
    last: 0,
    active: 0,
    msgs: 0,
  };
  const seen = new Set<string>();
  const times: number[] = [];
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line) continue;
    let j: {
      timestamp?: string;
      type?: string;
      uuid?: string;
      message?: {
        id?: string;
        model?: string;
        usage?: Record<string, number | undefined>;
      };
    };
    try {
      j = JSON.parse(line);
    } catch {
      continue;
    }
    const t = j.timestamp ? Date.parse(j.timestamp) : NaN;
    if (!Number.isNaN(t)) {
      if (t > until) continue;
      times.push(t);
    }
    const m = j.message;
    if (j.type !== 'assistant' || !m?.usage) continue;
    const id = m.id ?? j.uuid ?? '';
    if (seen.has(id)) continue;
    seen.add(id);
    const u = m.usage;
    r.inp += u.input_tokens ?? 0;
    r.cw += u.cache_creation_input_tokens ?? 0;
    r.cr += u.cache_read_input_tokens ?? 0;
    r.out += u.output_tokens ?? 0;
    if (m.model) r.model.add(m.model);
    r.msgs++;
  }
  times.sort((a, b) => a - b);
  for (const [i, t] of times.entries()) {
    const prev = times[i - 1];
    if (prev !== undefined && t - prev < GAP) r.active += t - prev;
  }
  r.first = times[0] ?? 0;
  r.last = times.at(-1) ?? 0;
  return r;
}

const rows: Row[] = [];
for (const f of readdirSync(dir).filter((f) => f.endsWith('.jsonl'))) {
  rows.push(scan(join(dir, f), `main ${f.slice(0, 8)}`));
  const sub = join(dir, f.replace(/\.jsonl$/, ''), 'subagents');
  if (!existsSync(sub)) continue;
  for (const s of readdirSync(sub).filter((s) => s.endsWith('.jsonl'))) {
    const metaF = join(sub, s.replace(/\.jsonl$/, '.meta.json'));
    let label = s.slice(6, 14);
    if (existsSync(metaF)) {
      try {
        const mt = JSON.parse(readFileSync(metaF, 'utf8'));
        label = `${mt.agentType ?? mt.subagent_type ?? ''} ${(mt.description ?? '').slice(0, 40)}`;
      } catch {}
    }
    rows.push(scan(join(sub, s), `  sub ${label}`));
  }
}
const k = (n: number) => `${(n / 1000).toFixed(0)}k`;
const min = (ms: number) => (ms / 60000).toFixed(1);
const T = { inp: 0, cw: 0, cr: 0, out: 0 };
for (const r of rows) {
  if (!r.msgs) continue;
  T.inp += r.inp;
  T.cw += r.cw;
  T.cr += r.cr;
  T.out += r.out;
  console.log(
    [
      r.label.padEnd(52),
      [...r.model].join(',').padEnd(18),
      'in',
      k(r.inp),
      'cw',
      k(r.cw),
      'cr',
      k(r.cr),
      'out',
      k(r.out),
      'act',
      min(r.active),
      'мин',
      new Date(r.first).toISOString().slice(11, 16),
      '→',
      new Date(r.last).toISOString().slice(11, 16),
    ].join(' '),
  );
}
const main = rows.filter((r) => r.label.startsWith('main') && r.msgs);
console.log(
  `ИТОГО in ${k(T.inp)} cw ${k(T.cw)} cr ${k(T.cr)} out ${k(T.out)}; активное время главной сессии ${min(main.reduce((a, r) => a + r.active, 0))} мин`,
);
