import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressJson } from 'dmg-ui';
import { FileLinkStore } from './file-link-store';

// Ссылки на экраны в файлах: имя файла — код (поэтому формат кода проверяет
// и хранилище), запись через временный файл и rename, не найдено и битый
// файл — `undefined`, прочие сбои чтения — бросок (беседа гасит его заметкой).

/** Код по формату `LINK_CODE`: 22 знака `[A-Za-z0-9_-]`. */
const CODE = 'Ab3_-Ab3_-Ab3_-Ab3_-Ab';

const ADDRESS: AddressJson = {
  screen: 'courseWish',
  params: { courseId: 'fafafafa-baba-4aba-8aba-babababababa' },
};

describe('FileLinkStore', () => {
  let root: string;
  let dir: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'file-link-store-'));
    dir = join(root, 'links', 'open-school-bot');
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  test('put, затем get новым экземпляром на том же каталоге — тот же адрес; файл — <код>.json', async () => {
    await new FileLinkStore(dir).put(CODE, ADDRESS);

    const loaded = await new FileLinkStore(dir).get(CODE);

    expect(loaded).toEqual(ADDRESS);
    expect(await readdir(dir)).toEqual([`${CODE}.json`]);
  });

  test('нет файла — undefined', async () => {
    expect(await new FileLinkStore(dir).get(CODE)).toBeUndefined();
  });

  test('битый JSON — undefined, без броска', async () => {
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, `${CODE}.json`), '{ не json');

    expect(await new FileLinkStore(dir).get(CODE)).toBeUndefined();
  });

  test('иной сбой чтения (на месте файла каталог) — бросок', async () => {
    await mkdir(join(dir, `${CODE}.json`), { recursive: true });

    await expect(new FileLinkStore(dir).get(CODE)).rejects.toThrow();
  });

  test('get с кодом не по формату — undefined; файл вне каталога не читается', async () => {
    await mkdir(dir, { recursive: true });
    await writeFile(join(root, 'secret.json'), JSON.stringify(ADDRESS));
    const store = new FileLinkStore(dir);

    const loaded = [
      await store.get('../../secret'),
      await store.get(''),
      await store.get(CODE.slice(1)),
      await store.get(`${CODE}x`),
      await store.get(`${CODE.slice(1)}/`),
    ];

    expect(loaded).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  test('put с кодом не по формату — бросок, ничего не записано', async () => {
    const store = new FileLinkStore(dir);

    await expect(store.put('../../x', ADDRESS)).rejects.toThrow();
    await expect(store.put(CODE.slice(1), ADDRESS)).rejects.toThrow();

    expect(existsSync(dir)).toBe(false);
    expect(existsSync(join(root, 'x.json'))).toBe(false);
  });

  test('одновременные put одного кода не мешают друг другу: файл — один из адресов, без временных', async () => {
    const other = { ...ADDRESS, params: { other: 1 } };
    const store = new FileLinkStore(dir);

    await Promise.all([store.put(CODE, ADDRESS), store.put(CODE, other)]);

    expect(await readdir(dir)).toEqual([`${CODE}.json`]);
    expect([ADDRESS, other]).toContainEqual((await store.get(CODE)) as never);
  });
});
