/**
 * Каждая работа в `work/` названа в живых разделах `work/index.md` — «В работе»
 * или «Ждёт выпуска»; закрытая уходит в `work/archive/` (D-OS-21). Исполняет `arch:check`.
 * @see ./work-index-check.test.ts
 */
import { readdir } from 'node:fs/promises';
import type { WorkIndexInput } from './work-index-check.types';

/** Служебные записи `work/` — не работы. */
const SERVICE = new Set([
  'index.md',
  'queue.md',
  'observations.md',
  'maps',
  'archive',
]);
/** Живые разделы `work/index.md`. */
const LIVE_SECTIONS = new Set(['В работе', 'Ждёт выпуска']);
/** Ссылка markdown на путь внутри `work/`: `](./x…)` или `](x…)`, без `../` и схемы. */
const LINK = /\]\((?!\.\.\/|[a-z]+:|#)(?:\.\/)?([^)\s#]+)/g;

const UNLISTED =
  'нет в «В работе» и «Ждёт выпуска» work/index.md — D-OS-21: закрытая работа уходит в work/archive/';
const FLAT =
  'файл вне служебных — D-OS-21: малая работа — каталог work/<дата>-<имя>/work.md';
const DANGLING =
  'записи нет — D-OS-21: строка работы ушла в архив вместе с ней';

/** Сверка записей `work/` с живыми разделами `work/index.md`. */
export class WorkIndexCheck {
  /** Записи `work/` и текст индекса с диска; `root` — корень репо; скрытые не в счёт. */
  static async read(root = '.'): Promise<WorkIndexInput> {
    return {
      entries: await readdir(`${root}/work`),
      maps: await readdir(`${root}/work/maps`).catch(() => []),
      index: await Bun.file(`${root}/work/index.md`).text(),
    };
  }

  /** Строки нарушений `<путь>: <что> — D-OS-21: <почему>`. */
  check(input: WorkIndexInput): string[] {
    const listed = this.listed(input.index);
    const works = input.entries.filter(
      (e) => !SERVICE.has(e) && !e.startsWith('.'),
    );
    const maps = input.maps.map((m) => `maps/${m}`);
    const existing = new Set([...works, ...maps]);
    return [
      ...[...works, ...maps]
        .filter((key) => !listed.has(key))
        .map((key) => `work/${key}: ${UNLISTED}`),
      ...works
        .filter((key) => key.endsWith('.md'))
        .map((key) => `work/${key}: ${FLAT}`),
      ...[...listed]
        .filter((key) => !existing.has(key))
        .map((key) => `work/index.md: ссылка на work/${key} — ${DANGLING}`),
    ];
  }

  /** Записи, названные ссылками живых разделов: каталог работы или `maps/<файл>`. */
  private listed(index: string): Set<string> {
    const keys = new Set<string>();
    for (const section of index.split(/^## /m).slice(1)) {
      const title = (section.split('\n', 1)[0] ?? '').trim();
      if (!LIVE_SECTIONS.has(title)) continue;
      for (const match of section.matchAll(LINK)) {
        const key = WorkIndexCheck.key(match[1] ?? '');
        if (key !== null) keys.add(key);
      }
    }
    return keys;
  }

  /** Запись `work/` по пути ссылки; служебная, архив и пустая — `null`. */
  private static key(path: string): string | null {
    const [head = '', file] = path.split('/');
    if (head === 'maps') return file ? `maps/${file}` : null;
    return head === '' || SERVICE.has(head) ? null : head;
  }
}
