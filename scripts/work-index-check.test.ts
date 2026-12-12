import { describe, expect, test } from 'bun:test';
import { WorkIndexCheck } from './work-index-check';
import type { WorkIndexInput } from './work-index-check.types';

const SERVICE = ['index.md', 'queue.md', 'observations.md', 'maps', 'archive'];

/** `work/index.md` с живыми разделами и разделом вне проверки. */
function index(live: string, waiting = '', other = ''): string {
  return [
    '# Работы',
    '## В работе',
    live,
    '## Координация',
    other,
    '## Ждёт выпуска',
    waiting,
  ].join('\n\n');
}

function check(input: Partial<WorkIndexInput>): string[] {
  return new WorkIndexCheck().check({
    entries: SERVICE,
    maps: [],
    index: index(''),
    ...input,
  });
}

describe('WorkIndexCheck — работа в work/ названа в живых разделах work/index.md (D-OS-21)', () => {
  test('работа в «В работе», другая в «Ждёт выпуска», карта в «В работе» — нарушений нет', () => {
    expect(
      check({
        entries: [...SERVICE, '2026-12-12-a', '2026-12-12-b'],
        maps: ['tasks.md'],
        index: index(
          '| [a](./2026-12-12-a/work.md) | … |\n| [maps/tasks](./maps/tasks.md) | … |',
          '| [b](./2026-12-12-b/summary.md) | … |',
        ),
      }),
    ).toEqual([]);
  });

  test('закрытая работа осталась в work/ — нарушение: в архив', () => {
    expect(
      check({
        entries: [...SERVICE, '2026-12-12-done'],
        index: index('', '', '| [done](./2026-12-12-done/work.md) |'),
      }),
    ).toEqual([
      'work/2026-12-12-done: нет в «В работе» и «Ждёт выпуска» work/index.md — D-OS-21: закрытая работа уходит в work/archive/',
    ]);
  });

  test('карта не названа — нарушение', () => {
    expect(check({ maps: ['old.md'] })).toEqual([
      'work/maps/old.md: нет в «В работе» и «Ждёт выпуска» work/index.md — D-OS-21: закрытая работа уходит в work/archive/',
    ]);
  });

  test('ссылка живого раздела на запись, которой нет, — нарушение', () => {
    expect(check({ index: index('| [gone](./2026-12-12-gone.md) |') })).toEqual(
      [
        'work/index.md: ссылка на work/2026-12-12-gone.md — записи нет — D-OS-21: строка работы ушла в архив вместе с ней',
      ],
    );
  });

  test('ссылки на архив и за пределы work/ в живых разделах — не записи work/', () => {
    expect(
      check({
        index: index(
          '[архив](./archive/2026-12-11-x/spec.md), [план](../docs/roadmap/index.md), [очередь](./queue.md)',
        ),
      }),
    ).toEqual([]);
  });

  test('малая работа одним файлом, даже названная, — нарушение: каталог', () => {
    expect(
      check({
        entries: [...SERVICE, '2026-12-12-flat.md'],
        index: index('| [flat](./2026-12-12-flat.md) |'),
      }),
    ).toEqual([
      'work/2026-12-12-flat.md: файл вне служебных — D-OS-21: малая работа — каталог work/<дата>-<имя>/work.md',
    ]);
  });

  test('скрытые записи work/ — не работы', () => {
    expect(check({ entries: [...SERVICE, '.DS_Store'] })).toEqual([]);
  });
});
