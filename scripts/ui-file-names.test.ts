// Имена файлов UI — правило `NM-01` по `naming-check.md` пакета `dmg-ui`.
import { describe, expect, it } from 'bun:test';
import { join } from 'node:path';
import { UiFileNames, type UiNamesLayout } from 'dmg-ui/testing';

const ROOT = join(import.meta.dir, '..');

/** Зоны фронта (D-OS-7): описание, код модуля, канал `chat`, общее фронта, оболочка бота. */
const LAYOUT: UiNamesLayout = {
  ui: 'platform/ui/src',
  logic: 'frontend/{m}/logic/src',
  channels: ['frontend/{m}/chat/src'],
  kits: ['frontend/app/src'],
  shells: ['runners/u7-bot/src/ui', 'runners/u7-bot/src/bridge'],
};

/** Каталоги обхода: шаблоны с `{m}` — под `frontend` (`Bun.Glob` не берёт `{a/b,c}`). */
const DIRS = [
  'platform/ui/src',
  'frontend',
  'runners/u7-bot/src/ui',
  'runners/u7-bot/src/bridge',
];

/** Все `.ts` каталога: путь от корня проекта через `/` и текст; нет каталога — пусто. */
const read = async (dir: string) =>
  Promise.all(
    [...new Bun.Glob(`${dir}/**/*.ts`).scanSync(ROOT)].map(async (path) => ({
      path,
      text: await Bun.file(join(ROOT, path)).text(),
    })),
  );

describe('имена файлов UI (NM-01)', () => {
  it('описание, код и канал модулей, оболочка бота — по naming.md', async () => {
    const files = (await Promise.all(DIRS.map(read))).flat();

    expect(new UiFileNames(LAYOUT).check(files)).toEqual([]);
  });
});
