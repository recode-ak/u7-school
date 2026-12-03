import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { StreamNumeratorAr } from '@u7-scl/domain/stream';
import { VersionConflict } from 'dmg-core/app';
import { expectOk, TempDir } from 'dmg-core/testing';
import { ValiError } from 'valibot';
import { StreamNumeratorId } from '../stream-numerator/stream-numerator-id';
import { StreamNumeratorJsonRepo } from './stream-numerator.json-repo';

// Репозиторий нумератора потоков (`<dbDir>/streams/stream-numerators.json`,
// Ф7а, В1): запись на школу, пишет её создание потока. Контракт по образцу
// `group-review.json-repo.test.ts`: round-trip, поиск по id, запись без version
// (D-36), устаревшая версия, битая запись — исключение, файл цел. Round-trip
// новой записи — `create` + `save`: `restore` + `save` в пустую базу даёт
// `VersionConflict` (D-36). Каталог временный, живые данные не читаются.

let tmpDir: TempDir;
beforeAll(() => {
  tmpDir = TempDir.create('stream-numerator-json-repo-test-');
});
afterAll(() => tmpDir.dispose());

const SCHOOL = 'a0000000-0000-4000-8000-000000000001';
const NUMERATOR = StreamNumeratorId.of(SCHOOL);
const BASE = 9;
const T0 = Date.UTC(2026, 5, 1, 10);
const DAY = 24 * 60 * 60 * 1000;
const filePath = (name: string) => tmpDir.file(name);

const makeNumerator = () =>
  expectOk(StreamNumeratorAr.create({ uuid: NUMERATOR }, T0));

type Row = Record<string, unknown>;
const readRows = async (path: string) =>
  JSON.parse(await Bun.file(path).text()) as Row[];

describe('StreamNumeratorJsonRepo — save и findById', () => {
  test('round-trip: созданный и выдавший номер нумератор читается по id тем же состоянием', async () => {
    const repo = new StreamNumeratorJsonRepo(filePath('roundtrip.json'));
    const numerator = makeNumerator();
    expectOk(numerator.issue(BASE, T0 + DAY));

    await repo.save(numerator);

    const read = await repo.findById(NUMERATOR);
    expect(read?.snapshot()).toEqual(numerator.snapshot());
    expect(read?.nextNumber(BASE)).toBe(11);
  });

  test('обновление: номер записывается на месте, строка в файле одна, версия растёт', async () => {
    const path = filePath('update.json');
    const repo = new StreamNumeratorJsonRepo(path);
    const first = makeNumerator();
    expectOk(first.issue(BASE, T0));
    await repo.save(first);

    const loaded = await repo.findById(NUMERATOR);
    if (!loaded) throw new Error('запись не найдена');
    expect(expectOk(loaded.issue(BASE, T0 + DAY))).toBe(11);
    await repo.save(loaded);

    const rows = await readRows(path);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      uuid: NUMERATOR,
      lastNumber: 11,
      updatedAt: T0 + DAY,
      version: 2,
    });
  });

  test('нумератора нет — undefined, файл не создаётся', async () => {
    const path = filePath('missing.json');
    const repo = new StreamNumeratorJsonRepo(path);

    expect(await repo.findById(NUMERATOR)).toBeUndefined();
    expect(await Bun.file(path).exists()).toBe(false);
  });

  test('гонка двух первых выдач: вторая новая запись с тем же id — VersionConflict, в файле не дубль', async () => {
    const path = filePath('first-race.json');
    const repo = new StreamNumeratorJsonRepo(path);
    const winner = makeNumerator();
    const loser = makeNumerator();
    expectOk(winner.issue(BASE, T0));
    expectOk(loser.issue(BASE, T0));
    await repo.save(winner);

    await expect(repo.save(loser)).rejects.toBeInstanceOf(VersionConflict);

    const rows = await readRows(path);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ lastNumber: 10 });
  });

  test('запись по устаревшей версии — VersionConflict, номер не выдан дважды', async () => {
    const path = filePath('stale.json');
    const repo = new StreamNumeratorJsonRepo(path);
    const created = makeNumerator();
    expectOk(created.issue(BASE, T0));
    await repo.save(created);
    const first = await repo.findById(NUMERATOR);
    const second = await repo.findById(NUMERATOR);
    if (!first || !second) throw new Error('запись не найдена');
    expect(expectOk(first.issue(BASE, T0 + DAY))).toBe(11);
    expect(expectOk(second.issue(BASE, T0 + DAY))).toBe(11);
    await repo.save(first);

    await expect(repo.save(second)).rejects.toBeInstanceOf(VersionConflict);

    expect(await readRows(path)).toEqual([
      expect.objectContaining({ lastNumber: 11, version: 2 }),
    ]);
  });

  test('в файле только id, номер и версионные поля — ничего лишнего', async () => {
    const path = filePath('shape.json');
    const repo = new StreamNumeratorJsonRepo(path);
    const numerator = makeNumerator();
    expectOk(numerator.issue(BASE, T0 + DAY));
    await repo.save(numerator);

    const [row] = await readRows(path);

    const allowed = ['uuid', 'lastNumber', 'createdAt', 'updatedAt', 'version'];
    expect(Object.keys(row ?? {}).filter((k) => !allowed.includes(k))).toEqual(
      [],
    );
  });
});

describe('StreamNumeratorJsonRepo — записи без полей (D-36)', () => {
  test('нет updatedAt и version → updatedAt = createdAt, version 0, номер сохранён', async () => {
    const path = filePath('no-version.json');
    await Bun.write(
      path,
      JSON.stringify([{ uuid: NUMERATOR, lastNumber: 12, createdAt: T0 }]),
    );
    const repo = new StreamNumeratorJsonRepo(path);

    const state = (await repo.findById(NUMERATOR))?.snapshot();

    expect(state).toEqual({
      uuid: NUMERATOR,
      lastNumber: 12,
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });

  test('запись без lastNumber читается: номера ещё не выдавали, основание считает с начала', async () => {
    const path = filePath('no-last-number.json');
    await Bun.write(
      path,
      JSON.stringify([{ uuid: NUMERATOR, createdAt: T0, updatedAt: T0 }]),
    );
    const repo = new StreamNumeratorJsonRepo(path);

    const read = await repo.findById(NUMERATOR);

    expect(read?.nextNumber(BASE)).toBe(10);
    expect(read?.snapshot()).toEqual({
      uuid: NUMERATOR,
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });

  test('запись без version после выдачи сохраняется с version 1', async () => {
    const path = filePath('no-version-update.json');
    await Bun.write(
      path,
      JSON.stringify([{ uuid: NUMERATOR, lastNumber: 12, createdAt: T0 }]),
    );
    const repo = new StreamNumeratorJsonRepo(path);

    const loaded = await repo.findById(NUMERATOR);
    if (!loaded) throw new Error('запись не найдена');
    expect(expectOk(loaded.issue(BASE, T0 + 200 * DAY))).toBe(13);
    await repo.save(loaded);

    expect(await readRows(path)).toEqual([
      expect.objectContaining({
        uuid: NUMERATOR,
        lastNumber: 13,
        version: 1,
      }),
    ]);
  });
});

describe('StreamNumeratorJsonRepo — битая запись', () => {
  test('невалидная запись — ValiError, файл не изменён', async () => {
    const path = filePath('broken.json');
    const text = JSON.stringify([{ uuid: 'not-a-uuid', lastNumber: 'десять' }]);
    await Bun.write(path, text);
    const repo = new StreamNumeratorJsonRepo(path);

    await expect(repo.findById(NUMERATOR)).rejects.toBeInstanceOf(ValiError);
    await expect(repo.save(makeNumerator())).rejects.toBeInstanceOf(ValiError);

    expect(await Bun.file(path).text()).toBe(text);
  });

  test('невалидный JSON — исключение, файл не изменён', async () => {
    const path = filePath('bad-json.json');
    const text = '[{"uuid": ';
    await Bun.write(path, text);
    const repo = new StreamNumeratorJsonRepo(path);

    await expect(repo.findById(NUMERATOR)).rejects.toThrow();
    await expect(repo.save(makeNumerator())).rejects.toThrow();

    expect(await Bun.file(path).text()).toBe(text);
  });
});
