import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { StreamAr, type StreamState } from '@u7-scl/domain/stream';
import { VersionConflict } from 'dmg-core/app';
import { expectOk, TempDir } from 'dmg-core/testing';
import { ValiError } from 'valibot';
import { StreamJsonRepo } from './stream.json-repo';

// Репозиторий потоков (`<dbDir>/streams/streams.json`, D-36). Перенос
// `infra/db/stream-json-repo.test.ts` (фильтр по schoolId) + контракт новой
// записи: запись без version (version 0, updatedAt = createdAt),
// round-trip, устаревшая версия, битая запись — исключение, файл цел.
// Каталог — временный, живые данные не читаются.

let tmpDir: TempDir;
beforeAll(() => {
  tmpDir = TempDir.create('stream-json-repo-test-');
});
afterAll(() => tmpDir.dispose());

const SCHOOL_A = 'a0000000-0000-4000-8000-000000000001';
const SCHOOL_B = 'b0000000-0000-4000-8000-000000000002';
const MENTOR = '660e8400-e29b-41d4-a716-446655440002';
const MODULE = '770e8400-e29b-41d4-a716-446655440003';
const STEP = '33333333-3333-4333-8333-333333333333';
const T0 = Date.UTC(2026, 5, 1, 10);
const HANDLE = '-1001234567890:42';

const snapshot = [
  {
    projectId: '11111111-1111-4111-8111-111111111111',
    projectTitle: 'Введение',
    lessons: [
      {
        lessonId: '22222222-2222-4222-8222-222222222222',
        lessonTitle: 'Урок 1',
        stepIds: [STEP],
      },
    ],
  },
];

const filePath = (name: string) => tmpDir.file(name);

const makeState = (extra: Partial<StreamState> = {}): StreamState => ({
  uuid: crypto.randomUUID(),
  schoolId: SCHOOL_A,
  title: 'Поток',
  description: 'Описание',
  mentorId: MENTOR,
  moduleId: MODULE,
  startDate: Date.UTC(2026, 5, 1, 12),
  status: 'enrollment',
  contentSnapshot: snapshot,
  createdAt: T0,
  updatedAt: T0,
  version: 0,
  ...extra,
});

const makeStream = (extra: Partial<StreamState> = {}) => {
  const {
    uuid,
    createdAt: at,
    version: _v,
    updatedAt: _u,
    status: _s,
    ...rest
  } = makeState(extra);
  return expectOk(StreamAr.create({ uuid, ...rest }, at));
};

/** Записывает состояния «как есть» (не через агрегат). */
async function repoWith(
  name: string,
  rows: unknown[],
): Promise<StreamJsonRepo> {
  const path = filePath(name);
  await Bun.write(path, JSON.stringify(rows));
  return new StreamJsonRepo(path);
}

describe('StreamJsonRepo — save и findById', () => {
  test('round-trip: сохранённый поток читается тем же состоянием', async () => {
    const repo = new StreamJsonRepo(filePath('streams-roundtrip.json'));
    const stream = makeStream({ enrollmentKey: 'секрет', goal: 'Цель' });

    await repo.save(stream);
    const found = await repo.findById(stream.uuid);

    expect(found?.snapshot()).toEqual(stream.snapshot());
  });

  test('findById несуществующего — undefined, файл не создаётся', async () => {
    const path = filePath('streams-missing.json');
    const repo = new StreamJsonRepo(path);

    expect(await repo.findById(crypto.randomUUID())).toBeUndefined();
    expect(await Bun.file(path).exists()).toBe(false);
  });
});

describe('StreamJsonRepo — прежние поля группы', () => {
  test('запись с telegramGroup* читается; после сохранения поля исчезают у всех записей, соседи целы', async () => {
    const old = {
      ...makeState({ title: 'Старый поток' }),
      telegramGroupId: '-1001234567890',
      telegramGroupInvite: 'https://t.me/+old_invite',
    };
    const neighbor = {
      ...makeState({ title: 'Соседний поток' }),
      telegramGroupId: '-1009876543210',
    };
    const repo = await repoWith('streams-drop-group.json', [old, neighbor]);

    expect((await repo.findById(old.uuid))?.snapshot().title).toBe(
      'Старый поток',
    );

    await repo.save(makeStream({ title: 'Новый поток' }));

    const rows = JSON.parse(
      await Bun.file(filePath('streams-drop-group.json')).text(),
    ) as Array<Record<string, unknown>>;
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect('telegramGroupId' in row).toBe(false);
      expect('telegramGroupInvite' in row).toBe(false);
    }
    expect(rows.find((r) => r.uuid === neighbor.uuid)?.title).toBe(
      'Соседний поток',
    );
  });
});

describe('StreamJsonRepo — тема и завершение', () => {
  test('completedAt, topic со сроком и topicRemovedAt читаются из файла', async () => {
    const completedAt = T0 + 2000;
    const live = makeState({
      status: 'completed',
      completedAt,
      topic: { handle: HANDLE, removeAt: T0 + 9000 },
    });
    const removed = makeState({
      status: 'completed',
      completedAt,
      topicRemovedAt: T0 + 9000,
    });
    const repo = await repoWith('streams-topic-roundtrip.json', [
      live,
      removed,
    ]);

    expect((await repo.findById(live.uuid))?.snapshot()).toEqual(live);
    expect((await repo.findById(removed.uuid))?.snapshot()).toEqual(removed);
  });
});

describe('StreamJsonRepo — findByIds', () => {
  test('отдаёт только найденные потоки; чужих id и пустого набора нет', async () => {
    const [a, b, c] = [
      crypto.randomUUID(),
      crypto.randomUUID(),
      crypto.randomUUID(),
    ];
    const repo = await repoWith('streams-by-ids.json', [
      makeState({ uuid: a }),
      makeState({ uuid: b }),
      makeState({ uuid: c }),
    ]);

    const found = await repo.findByIds([c, a, crypto.randomUUID()]);

    expect(found.map((s) => s.uuid).sort()).toEqual([a, c].sort());
    expect(await repo.findByIds([])).toEqual([]);
  });
});

describe('StreamJsonRepo — findTopicsDue', () => {
  test('потоки с темой, чей срок наступил к моменту: любой статус, граница включена; без срока и без темы — нет', async () => {
    const at = T0 + 10_000;
    const early = crypto.randomUUID();
    const boundary = crypto.randomUUID();
    const later = crypto.randomUUID();
    const noDeadline = crypto.randomUUID();
    const noTopic = crypto.randomUUID();
    const removed = crypto.randomUUID();
    const repo = await repoWith('streams-topics-due.json', [
      makeState({
        uuid: early,
        status: 'completed',
        topic: { handle: HANDLE, removeAt: at - 1 },
      }),
      makeState({
        uuid: boundary,
        status: 'archived',
        topic: { handle: HANDLE, removeAt: at },
      }),
      makeState({
        uuid: later,
        status: 'completed',
        topic: { handle: HANDLE, removeAt: at + 1 },
      }),
      makeState({
        uuid: noDeadline,
        status: 'active',
        topic: { handle: HANDLE },
      }),
      makeState({ uuid: noTopic, status: 'completed' }),
      makeState({ uuid: removed, status: 'completed', topicRemovedAt: T0 }),
    ]);

    const found = await repo.findTopicsDue(at);

    expect(found.map((s) => s.uuid).sort()).toEqual([early, boundary].sort());
    expect(await repo.findTopicsDue(T0)).toEqual([]);
  });
});

describe('StreamJsonRepo — версия (D-36)', () => {
  test('запись по устаревшей версии — VersionConflict', async () => {
    const repo = new StreamJsonRepo(filePath('streams-stale.json'));
    const stream = makeStream();
    await repo.save(stream);
    const first = await repo.findById(stream.uuid);
    const second = await repo.findById(stream.uuid);
    if (!first || !second) throw new Error('поток не найден');
    expectOk(first.activate(T0 + 1000));
    expectOk(second.activate(T0 + 2000));
    await repo.save(first);

    await expect(repo.save(second)).rejects.toBeInstanceOf(VersionConflict);
    expect((await repo.findById(stream.uuid))?.snapshot().updatedAt).toBe(
      T0 + 1000,
    );
  });
});

describe('StreamJsonRepo — записи без version', () => {
  const record = (uuid: string, extra: Record<string, unknown> = {}) => ({
    uuid,
    schoolId: SCHOOL_A,
    title: 'Поток',
    description: 'Описание',
    mentorId: MENTOR,
    moduleId: MODULE,
    startDate: Date.UTC(2026, 5, 1, 12),
    status: 'active',
    contentSnapshot: snapshot,
    createdAt: T0,
    ...extra,
  });

  test('нет updatedAt и version → updatedAt = createdAt, version = 0', async () => {
    const id = crypto.randomUUID();
    const repo = await repoWith('streams-record.json', [record(id)]);

    const state = (await repo.findById(id))?.snapshot();

    expect(state).toMatchObject({
      uuid: id,
      startDate: Date.UTC(2026, 5, 1, 12),
      createdAt: T0,
      updatedAt: T0,
      version: 0,
      status: 'active',
    });
    // Поля темы и завершения необязательны: старый файл читается без миграции
    expect(state).not.toHaveProperty('completedAt');
    expect(state).not.toHaveProperty('topic');
    expect(state).not.toHaveProperty('topicRemovedAt');
  });

  test('запись без version после перехода сохраняется с version 1, соседние записи целы', async () => {
    const id = crypto.randomUUID();
    const neighbour = crypto.randomUUID();
    const path = filePath('streams-record-transition.json');
    const repo = await repoWith('streams-record-transition.json', [
      record(id, { status: 'active' }),
      record(neighbour),
    ]);

    const loaded = await repo.findById(id);
    if (!loaded) throw new Error('поток не найден');
    expectOk(loaded.complete(T0 + 5000, T0 + 8 * 86_400_000));
    await repo.save(loaded);

    const rows = JSON.parse(await Bun.file(path).text()) as StreamState[];
    expect(rows.find((r) => r.uuid === id)).toMatchObject({
      status: 'completed',
      version: 1,
      startDate: Date.UTC(2026, 5, 1, 12),
    });
    expect((await repo.findById(neighbour))?.snapshot().createdAt).toBe(T0);
  });
});

describe('StreamJsonRepo — выборки', () => {
  const ids = (): [string, string, string] => [
    crypto.randomUUID(),
    crypto.randomUUID(),
    crypto.randomUUID(),
  ];

  test('findAll фильтрует по schoolId', async () => {
    const [a1, a2, b1] = ids();
    const repo = await repoWith('streams-school.json', [
      makeState({ uuid: a1, schoolId: SCHOOL_A }),
      makeState({ uuid: a2, schoolId: SCHOOL_A }),
      makeState({ uuid: b1, schoolId: SCHOOL_B }),
    ]);

    const a = await repo.findAll({ schoolId: SCHOOL_A });
    const b = await repo.findAll({ schoolId: SCHOOL_B });

    expect(a.map((s) => s.uuid)).toEqual([a1, a2]);
    expect(b.map((s) => s.uuid)).toEqual([b1]);
  });

  test('findAll фильтрует по status и mentorId; без фильтра — все', async () => {
    const [x, y, z] = ids();
    const other = '880e8400-e29b-41d4-a716-446655440009';
    const repo = await repoWith('streams-filter.json', [
      makeState({ uuid: x, status: 'active' }),
      makeState({ uuid: y, status: 'completed', mentorId: other }),
      makeState({ uuid: z, status: 'active', mentorId: other }),
    ]);

    expect(
      (await repo.findAll({ status: 'active' })).map((s) => s.uuid),
    ).toEqual([x, z]);
    expect(
      (await repo.findAll({ mentorId: other })).map((s) => s.uuid),
    ).toEqual([y, z]);
    expect(
      (await repo.findAll({ status: 'active', mentorId: other })).map(
        (s) => s.uuid,
      ),
    ).toEqual([z]);
    expect(await repo.findAll({})).toHaveLength(3);
  });
});

describe('StreamJsonRepo — битая запись', () => {
  test('невалидная запись — ValiError, файл не изменён', async () => {
    const path = filePath('streams-broken.json');
    const text = JSON.stringify([
      makeState(),
      { uuid: 'not-a-uuid', status: 'nonsense' },
    ]);
    await Bun.write(path, text);
    const repo = new StreamJsonRepo(path);

    await expect(repo.findAll({})).rejects.toBeInstanceOf(ValiError);
    await expect(repo.save(makeStream())).rejects.toBeInstanceOf(ValiError);

    expect(await Bun.file(path).text()).toBe(text);
  });

  test('невалидный JSON — исключение, файл не изменён', async () => {
    const path = filePath('streams-bad-json.json');
    const text = '[{"uuid": ';
    await Bun.write(path, text);
    const repo = new StreamJsonRepo(path);

    await expect(repo.findById(crypto.randomUUID())).rejects.toThrow();
    await expect(repo.save(makeStream())).rejects.toThrow();

    expect(await Bun.file(path).text()).toBe(text);
  });
});

describe('StreamJsonRepo — findTopicsToAnnounce', () => {
  test('потоки, которым пора напомнить об удалении темы: окно двое суток до срока, без отметки; любой статус', async () => {
    const DAY = 24 * 60 * 60 * 1000;
    const at = T0 + 10 * DAY;
    const due = crypto.randomUUID();
    const archived = crypto.randomUUID();
    const early = crypto.randomUUID();
    const announced = crypto.randomUUID();
    const passed = crypto.randomUUID();
    const noDeadline = crypto.randomUUID();
    const repo = await repoWith('streams-topics-announce.json', [
      makeState({
        uuid: due,
        status: 'completed',
        topic: { handle: HANDLE, removeAt: at + DAY },
      }),
      makeState({
        uuid: archived,
        status: 'archived',
        topic: { handle: HANDLE, removeAt: at + 2 * DAY },
      }),
      makeState({
        uuid: early,
        status: 'completed',
        topic: { handle: HANDLE, removeAt: at + 2 * DAY + 1 },
      }),
      makeState({
        uuid: announced,
        status: 'completed',
        topic: { handle: HANDLE, removeAt: at + DAY, announcedAt: at - 1 },
      }),
      makeState({
        uuid: passed,
        status: 'completed',
        topic: { handle: HANDLE, removeAt: at },
      }),
      makeState({
        uuid: noDeadline,
        status: 'active',
        topic: { handle: HANDLE },
      }),
    ]);

    const found = await repo.findTopicsToAnnounce(at);

    expect(found.map((s) => s.uuid).sort()).toEqual([due, archived].sort());
  });
});
