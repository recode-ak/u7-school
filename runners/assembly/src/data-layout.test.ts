import { describe, expect, test } from 'bun:test';
import { DATA_FILES, DATA_MODULES } from './data-layout';

const MODULES = DATA_MODULES;

describe('DATA_FILES', () => {
  test('покрыты все агрегаты всех модулей, кроме агрегатов без репозитория', () => {
    const names = MODULES.flatMap((m) => m.aggregates.map((a) => a.name));
    const missing = names.filter((n) => !(n in DATA_FILES));
    expect(missing).toEqual([]);
  });

  test('нет лишних ключей: каждый ключ — имя агрегата какого-то модуля', () => {
    const names = new Set<string>(
      MODULES.flatMap((m) => m.aggregates.map((a) => a.name)),
    );
    expect(Object.keys(DATA_FILES).filter((k) => !names.has(k))).toEqual([]);
  });

  // Ключ — имя агрегата `group-participant`; путь закреплён: файл
  // участников группы входит в бэкап по каталогу `streams/` без правки скрипта.
  test('участники группы студентов — streams/group-participants.json', () => {
    expect(DATA_FILES['group-participant']).toBe(
      'streams/group-participants.json',
    );
  });

  // Ключ — имя агрегата `group-review`: круг пересмотра выпускников,
  // одна запись на школу; файл входит в бэкап по каталогу `streams/`.
  test('круг пересмотра выпускников — streams/group-reviews.json', () => {
    expect(DATA_FILES['group-review']).toBe('streams/group-reviews.json');
  });

  // Ключ — имя агрегата `stream-numerator`: нумератор потоков школы,
  // одна запись на школу; файл входит в бэкап по каталогу `streams/`.
  test('нумератор потоков школы — streams/stream-numerators.json', () => {
    expect(DATA_FILES['stream-numerator']).toBe(
      'streams/stream-numerators.json',
    );
  });
});
