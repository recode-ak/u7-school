import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  GroupParticipantAr,
  type GroupParticipantState,
} from '@u7-scl/domain/stream';
import { VersionConflict } from 'dmg-core/app';
import { expectOk, TempDir } from 'dmg-core/testing';
import { ValiError } from 'valibot';
import { GroupParticipantId } from '../group-participant/group-participant-id';
import { GroupParticipantJsonRepo } from './group-participant.json-repo';

// Репозиторий участников группы студентов (`<dbDir>/streams/group-participants.json`):
// запись на человека. Контракт по образцу `enrollment-attempt.json-repo.test.ts`:
// round-trip, поиск по id, выборка вошедших в обход, запись без version (D-36),
// устаревшая версия, битая запись — исключение, файл цел. Один человек — одна
// запись (В1): id выводит прикладной слой (`GroupParticipantId`), вторая запись
// того же человека — `VersionConflict`, а не дубль в файле (гонка двух первых
// сигналов). В файле только человек, статусы и моменты (В12). Каталог
// временный, живые данные не читаются.

let tmpDir: TempDir;
beforeAll(() => {
  tmpDir = TempDir.create('group-participant-json-repo-test-');
});
afterAll(() => tmpDir.dispose());

const USER = '11111111-1111-4111-8111-111111111111';
const OTHER_USER = '22222222-2222-4222-8222-222222222222';
const THIRD_USER = '33333333-3333-4333-8333-333333333333';
const SCHOOL = 'a0000000-0000-4000-8000-000000000001';
const T0 = Date.UTC(2026, 5, 1, 10);
const MINUTE = 60_000;
const filePath = (name: string) => tmpDir.file(name);

const makeParticipant = (userId = USER) =>
  expectOk(
    GroupParticipantAr.create(
      { uuid: GroupParticipantId.of(SCHOOL, userId), userId },
      T0,
    ),
  );

/** Участник с входом в обход (в списке). */
const outsiderOf = (userId: string) => {
  const ar = makeParticipant(userId);
  expectOk(ar.noteJoined(false, T0 + MINUTE));
  return ar;
};

const makeState = (
  extra: Partial<GroupParticipantState> = {},
): GroupParticipantState => ({
  uuid: GroupParticipantId.of(SCHOOL, USER),
  userId: USER,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

async function repoWith(name: string, rows: unknown[]) {
  await Bun.write(filePath(name), JSON.stringify(rows));
  return new GroupParticipantJsonRepo(filePath(name));
}

const readRows = async (path: string) =>
  JSON.parse(await Bun.file(path).text()) as GroupParticipantState[];

describe('GroupParticipantJsonRepo — save и findById', () => {
  test('round-trip: сохранённый участник читается по id тем же состоянием, с заявкой и входом', async () => {
    const repo = new GroupParticipantJsonRepo(filePath('roundtrip.json'));
    const participant = makeParticipant();
    expectOk(participant.requestJoin(false, T0 + MINUTE));
    expectOk(participant.noteJoined(false, T0 + 2 * MINUTE));

    await repo.save(participant);

    const read = await repo.findById(participant.uuid);
    expect(read?.snapshot()).toEqual(participant.snapshot());
    expect(read?.snapshot()).toMatchObject({
      request: { status: 'pending', requestedAt: T0 + MINUTE },
      outsider: { since: T0 + 2 * MINUTE },
    });
  });

  test('участника нет — undefined, файл не создаётся', async () => {
    const path = filePath('missing.json');
    const repo = new GroupParticipantJsonRepo(path);

    expect(
      await repo.findById(GroupParticipantId.of(SCHOOL, USER)),
    ).toBeUndefined();
    expect(await Bun.file(path).exists()).toBe(false);
  });

  test('записи разных людей лежат рядом и ищутся по своему id', async () => {
    const path = filePath('people.json');
    const repo = new GroupParticipantJsonRepo(path);
    const a = makeParticipant(USER);
    const b = makeParticipant(OTHER_USER);

    await repo.save(a);
    await repo.save(b);

    expect(await readRows(path)).toHaveLength(2);
    expect((await repo.findById(b.uuid))?.snapshot().userId).toBe(OTHER_USER);
    expect((await repo.findById(a.uuid))?.snapshot().userId).toBe(USER);
  });

  test('обновление: запись правится на месте, строк в файле по-прежнему одна, версия растёт', async () => {
    const path = filePath('update.json');
    const repo = new GroupParticipantJsonRepo(path);
    await repo.save(makeParticipant());

    const loaded = await repo.findById(GroupParticipantId.of(SCHOOL, USER));
    if (!loaded) throw new Error('запись не найдена');
    expectOk(loaded.requestJoin(false, T0 + MINUTE));
    await repo.save(loaded);

    const rows = await readRows(path);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      request: { status: 'pending' },
      version: 1,
    });
  });

  test('один человек — одна запись: вторая новая запись того же человека — VersionConflict, в файле не дубль', async () => {
    const path = filePath('same-person.json');
    const repo = new GroupParticipantJsonRepo(path);
    await repo.save(makeParticipant());

    await expect(repo.save(makeParticipant())).rejects.toBeInstanceOf(
      VersionConflict,
    );

    expect(await readRows(path)).toHaveLength(1);
  });

  test('запись по устаревшей версии — VersionConflict', async () => {
    const repo = new GroupParticipantJsonRepo(filePath('stale.json'));
    await repo.save(makeParticipant());
    const first = await repo.findById(GroupParticipantId.of(SCHOOL, USER));
    const second = await repo.findById(GroupParticipantId.of(SCHOOL, USER));
    if (!first || !second) throw new Error('запись не найдена');
    expectOk(first.requestJoin(false, T0 + MINUTE));
    expectOk(second.requestJoin(false, T0 + 2 * MINUTE));
    await repo.save(first);

    await expect(repo.save(second)).rejects.toBeInstanceOf(VersionConflict);
  });

  test('в файле только человек, заявка, вход и версионные поля — ничего лишнего', async () => {
    const path = filePath('shape.json');
    const repo = new GroupParticipantJsonRepo(path);
    const participant = makeParticipant();
    expectOk(participant.requestJoin(false, T0 + MINUTE));
    expectOk(participant.approve(T0 + 2 * MINUTE));
    expectOk(participant.noteJoined(false, T0 + 3 * MINUTE));
    expectOk(participant.exclude(false, T0 + 4 * MINUTE));
    await repo.save(participant);

    const [row] = (await readRows(path)) as unknown as Record<
      string,
      unknown
    >[];

    const allowed = [
      'uuid',
      'userId',
      'request',
      'outsider',
      'createdAt',
      'updatedAt',
      'version',
    ];
    expect(Object.keys(row ?? {}).filter((k) => !allowed.includes(k))).toEqual(
      [],
    );
  });
});

describe('GroupParticipantJsonRepo — findOutsiders', () => {
  test('отдаёт участников с записью о входе в обход, в том числе исключённых; без входа — нет', async () => {
    const repo = new GroupParticipantJsonRepo(filePath('outsiders.json'));
    const listed = outsiderOf(USER);
    const excluded = outsiderOf(OTHER_USER);
    expectOk(excluded.exclude(false, T0 + 5 * MINUTE));
    const requestOnly = makeParticipant(THIRD_USER);
    expectOk(requestOnly.requestJoin(false, T0 + MINUTE));
    for (const one of [listed, excluded, requestOnly]) await repo.save(one);

    const found = await repo.findOutsiders();

    expect(found.map((one) => one.uuid).sort()).toEqual(
      [listed.uuid, excluded.uuid].sort(),
    );
  });

  test('файла нет — пустой список', async () => {
    const repo = new GroupParticipantJsonRepo(filePath('no-file.json'));

    expect(await repo.findOutsiders()).toEqual([]);
  });
});

describe('GroupParticipantJsonRepo — записи без version (D-36)', () => {
  test('нет updatedAt и version → updatedAt = createdAt, version = 0', async () => {
    const id = GroupParticipantId.of(SCHOOL, USER);
    const repo = await repoWith('no-version.json', [
      {
        uuid: id,
        userId: USER,
        request: { status: 'pending', requestedAt: T0 },
        createdAt: T0,
      },
    ]);

    const state = (await repo.findById(id))?.snapshot();

    expect(state).toMatchObject({
      uuid: id,
      request: { status: 'pending', requestedAt: T0 },
      createdAt: T0,
      updatedAt: T0,
      version: 0,
    });
  });

  test('запись без version после решения сохраняется с version 1, соседние записи целы', async () => {
    const path = filePath('no-version-update.json');
    const id = GroupParticipantId.of(SCHOOL, USER);
    const neighbour = GroupParticipantId.of(SCHOOL, OTHER_USER);
    const repo = await repoWith('no-version-update.json', [
      {
        uuid: id,
        userId: USER,
        request: { status: 'pending', requestedAt: T0 },
        createdAt: T0,
      },
      makeState({ uuid: neighbour, userId: OTHER_USER }),
    ]);

    const loaded = await repo.findById(id);
    if (!loaded) throw new Error('запись не найдена');
    expectOk(loaded.approve(T0 + MINUTE));
    await repo.save(loaded);

    const rows = await readRows(path);
    expect(rows.find((r) => r.uuid === id)).toMatchObject({
      request: { status: 'approved', by: 'organizer' },
      version: 1,
    });
    expect(rows.find((r) => r.uuid === neighbour)).toMatchObject({
      userId: OTHER_USER,
      version: 0,
    });
  });
});

describe('GroupParticipantJsonRepo — битая запись', () => {
  test('невалидная запись — ValiError, файл не изменён', async () => {
    const path = filePath('broken.json');
    const text = JSON.stringify([
      makeState(),
      { uuid: 'not-a-uuid', request: { status: 'maybe' } },
    ]);
    await Bun.write(path, text);
    const repo = new GroupParticipantJsonRepo(path);

    await expect(
      repo.findById(GroupParticipantId.of(SCHOOL, USER)),
    ).rejects.toBeInstanceOf(ValiError);
    await expect(repo.findOutsiders()).rejects.toBeInstanceOf(ValiError);
    await expect(repo.save(makeParticipant(OTHER_USER))).rejects.toBeInstanceOf(
      ValiError,
    );

    expect(await Bun.file(path).text()).toBe(text);
  });

  test('невалидный JSON — исключение, файл не изменён', async () => {
    const path = filePath('bad-json.json');
    const text = '[{"uuid": ';
    await Bun.write(path, text);
    const repo = new GroupParticipantJsonRepo(path);

    await expect(
      repo.findById(GroupParticipantId.of(SCHOOL, USER)),
    ).rejects.toThrow();
    await expect(repo.save(makeParticipant())).rejects.toThrow();

    expect(await Bun.file(path).text()).toBe(text);
  });
});
