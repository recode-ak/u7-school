import { afterAll, describe, expect, test } from 'bun:test';
import {
  ReviewCampaignAr,
  type ReviewCampaignState,
} from '@u7-scl/domain/peer-review';
import { VersionConflict } from 'dmg-core/app';
import { expectOk, TempDir } from 'dmg-core/testing';
import { ValiError } from 'valibot';
import {
  campaign,
  DAY,
  IDS,
  T0,
} from '../review-campaign/review-campaign.fixture';
import { ReviewCampaignJsonRepo } from './review-campaign.json-repo';

// Перенос legacy `infra/db/review-campaign-json-repo.test.ts` на VersionedRepository
// + блок «записи без updatedAt и version» (образец — wish.json-repo.test.ts). Только временный каталог
// (данные `data/` не читаются и не пишутся).

const tmpDir = TempDir.create('review-campaign-json-repo-');
afterAll(() => tmpDir.dispose());

const path = (name: string) => tmpDir.file(name);
const FAR = Date.UTC(2099, 0, 1);
const PAST = Date.UTC(2020, 0, 1);

/** Новый агрегат через `create` (ещё не записан). */
function make(
  over: Partial<{
    uuid: string;
    scopeId: string;
    subjectId: string;
    mentorId: string;
    at: number;
    subjectOutcome: ReviewCampaignState['payload']['subjectOutcome'];
  }> = {},
): ReviewCampaignAr {
  return expectOk(
    ReviewCampaignAr.create(
      {
        uuid: over.uuid ?? crypto.randomUUID(),
        scopeId: over.scopeId ?? IDS.scope,
        subjectId: over.subjectId ?? IDS.alice,
        mentorId: over.mentorId ?? IDS.mentor,
        subjectOutcome: over.subjectOutcome ?? 'completed_passed',
        participantIds: [],
      },
      over.at ?? T0,
    ),
  );
}

/** Записи «как есть» (в т.ч. без updatedAt и version) — и репозиторий над ними. */
async function repoWith(name: string, rows: unknown[]) {
  await Bun.write(path(name), JSON.stringify(rows));
  return new ReviewCampaignJsonRepo(path(name));
}

/** Запись без updatedAt и version (даты числом). */
const legacyRow = (over: Record<string, unknown> = {}) => ({
  uuid: crypto.randomUUID(),
  context: 'stream_fate',
  scopeId: IDS.scope,
  subjectId: IDS.alice,
  createdAt: Date.UTC(2026, 8, 20, 10),
  expiresAt: Date.UTC(2026, 8, 27, 10),
  participants: [IDS.bob],
  payload: { subjectOutcome: 'completed_passed', mentorId: IDS.mentor },
  ...over,
});

describe('ReviewCampaignJsonRepo: save и поиск', () => {
  test('save + findById: round-trip нового формата (числа)', async () => {
    const repo = new ReviewCampaignJsonRepo(path('roundtrip.json'));
    const ar = make();
    await repo.save(ar);

    expect((await repo.findById(ar.uuid))?.snapshot()).toEqual(ar.snapshot());
    expect(await repo.findById(crypto.randomUUID())).toBeUndefined();
    const raw = (await Bun.file(
      path('roundtrip.json'),
    ).json()) as ReviewCampaignState[];
    expect(typeof raw[0]?.createdAt).toBe('number');
    expect(typeof raw[0]?.expiresAt).toBe('number');
  });

  test('findBySubject: ключ (scopeId, subjectId)', async () => {
    const repo = new ReviewCampaignJsonRepo(path('by-subject.json'));
    const ar = make();
    await repo.save(ar);

    expect((await repo.findBySubject(IDS.scope, IDS.alice))?.uuid).toBe(
      ar.uuid,
    );
    expect(await repo.findBySubject(IDS.scope, IDS.bob)).toBeUndefined();
    expect(await repo.findBySubject(IDS.scope2, IDS.alice)).toBeUndefined();
  });

  test('findByIds: в порядке входа, неизвестный id пропущен', async () => {
    const repo = new ReviewCampaignJsonRepo(path('by-ids.json'));
    const first = make({ subjectId: IDS.alice });
    const second = make({ subjectId: IDS.bob });
    await repo.save(first);
    await repo.save(second);

    const found = await repo.findByIds([
      second.uuid,
      crypto.randomUUID(),
      first.uuid,
    ]);

    expect(found.map((ar) => ar.uuid)).toEqual([second.uuid, first.uuid]);
  });

  test('дубль ключа (scopeId, subjectId) с другим uuid — VersionConflict, файл не изменён', async () => {
    const repo = new ReviewCampaignJsonRepo(path('unique.json'));
    await repo.save(make());
    const before = await Bun.file(path('unique.json')).text();

    await expect(repo.save(make())).rejects.toBeInstanceOf(VersionConflict);

    expect(await Bun.file(path('unique.json')).text()).toBe(before);
  });

  test('дубль ключа из трёх частей (скоуп, субъект, вид) того же вида, но другого исхода — VersionConflict, файл не изменён', async () => {
    const repo = new ReviewCampaignJsonRepo(path('unique-same-kind.json'));
    await repo.save(make({ subjectOutcome: 'dropped' }));
    const before = await Bun.file(path('unique-same-kind.json')).text();

    await expect(
      repo.save(make({ subjectOutcome: 'never_started' })),
    ).rejects.toBeInstanceOf(VersionConflict);

    expect(await Bun.file(path('unique-same-kind.json')).text()).toBe(before);
  });

  test('две кампании пары разных видов («ушёл» и «завершил») — обе сохранены', async () => {
    const repo = new ReviewCampaignJsonRepo(path('two-kinds.json'));
    const left = make({ subjectOutcome: 'dropped' });
    const done = make({ subjectOutcome: 'completed_passed' });
    await repo.save(left);
    await repo.save(done);

    const raw = (await Bun.file(
      path('two-kinds.json'),
    ).json()) as ReviewCampaignState[];
    expect(raw.map((r) => r.uuid).sort()).toEqual(
      [left.uuid, done.uuid].sort(),
    );
  });

  test('findByFate: кампания нужного вида; другого вида, пары или потока — undefined', async () => {
    const repo = new ReviewCampaignJsonRepo(path('by-fate.json'));
    const left = make({ subjectOutcome: 'never_started' });
    const done = make({ subjectOutcome: 'completed_not_passed' });
    await repo.save(left);
    await repo.save(done);

    expect((await repo.findByFate(IDS.scope, IDS.alice, 'left'))?.uuid).toBe(
      left.uuid,
    );
    expect(
      (await repo.findByFate(IDS.scope, IDS.alice, 'completed'))?.uuid,
    ).toBe(done.uuid);
    expect(await repo.findByFate(IDS.scope, IDS.bob, 'left')).toBeUndefined();
    expect(
      await repo.findByFate(IDS.scope2, IDS.alice, 'left'),
    ).toBeUndefined();
  });

  test('findByFate: у пары только «завершил» — «ушёл» не найден', async () => {
    const repo = new ReviewCampaignJsonRepo(path('by-fate-one.json'));
    await repo.save(make({ subjectOutcome: 'completed_passed' }));

    expect(await repo.findByFate(IDS.scope, IDS.alice, 'left')).toBeUndefined();
  });

  test('обновление: save → closeWindow → save — одна запись, версия +1, expiresAt обновлён, остальные на месте', async () => {
    const repo = new ReviewCampaignJsonRepo(path('update.json'));
    const left = make({ subjectOutcome: 'dropped' });
    const other = make({ subjectId: IDS.bob });
    await repo.save(left);
    await repo.save(other);
    const closeAt = T0 + DAY;

    const loaded = await repo.findById(left.uuid);
    if (!loaded) throw new Error('запись не найдена');
    expectOk(loaded.closeWindow(closeAt));
    await repo.save(loaded);

    const raw = (await Bun.file(
      path('update.json'),
    ).json()) as ReviewCampaignState[];
    expect(raw).toHaveLength(2);
    expect(raw.filter((r) => r.uuid === left.uuid)).toMatchObject([
      { version: 1, expiresAt: closeAt },
    ]);
    expect(raw.find((r) => r.uuid === other.uuid)).toEqual(other.snapshot());
    expect(await repo.findActiveBySubject(IDS.alice, closeAt)).toEqual([]);
    expect(await repo.findActiveBySubject(IDS.alice, closeAt - 1)).toHaveLength(
      1,
    );
  });

  test('findActiveBySubject: только неистёкшие, где пользователь — субъект', async () => {
    const live = campaign({ expiresAt: FAR });
    const expired = campaign({ scopeId: IDS.scope2, expiresAt: PAST });
    const asMentor = campaign({
      subjectId: IDS.bob,
      participants: [],
      payload: { subjectOutcome: 'dropped', mentorId: IDS.alice },
      expiresAt: FAR,
    });
    const repo = await repoWith('active-subject.json', [
      live,
      expired,
      asMentor,
    ]);

    const found = await repo.findActiveBySubject(IDS.alice, T0);

    expect(found.map((c) => c.uuid)).toEqual([live.uuid]);
  });

  test('findActiveByMentor: только неистёкшие, где пользователь — ментор', async () => {
    const live = campaign({ expiresAt: FAR });
    const expired = campaign({ scopeId: IDS.scope2, expiresAt: PAST });
    const asSubject = campaign({
      subjectId: IDS.mentor,
      expiresAt: FAR,
      participants: [],
      payload: { subjectOutcome: 'dropped', mentorId: IDS.carol },
    });
    const repo = await repoWith('active-mentor.json', [
      live,
      expired,
      asSubject,
    ]);

    const found = await repo.findActiveByMentor(IDS.mentor, T0);

    expect(found.map((c) => c.uuid)).toEqual([live.uuid]);
  });

  test('«активна» — по параметру at: граница включительно (at >= expiresAt — закрыта)', async () => {
    const row = campaign();
    const repo = await repoWith('boundary.json', [row]);

    expect(
      await repo.findActiveBySubject(IDS.alice, row.expiresAt - 1),
    ).toHaveLength(1);
    expect(
      await repo.findActiveBySubject(IDS.alice, row.expiresAt),
    ).toHaveLength(0);
    expect(
      await repo.findActiveByMentor(IDS.mentor, row.expiresAt - 1),
    ).toHaveLength(1);
    expect(
      await repo.findActiveByMentor(IDS.mentor, row.expiresAt),
    ).toHaveLength(0);
  });
});

describe('ReviewCampaignJsonRepo: записи без updatedAt и version', () => {
  test('updatedAt = createdAt, version = 0', async () => {
    const row = legacyRow();
    const repo = await repoWith('legacy.json', [row]);

    const state = (await repo.findById(row.uuid))?.snapshot();

    expect(state?.createdAt).toBe(Date.UTC(2026, 8, 20, 10));
    expect(state?.expiresAt).toBe(Date.UTC(2026, 8, 27, 10));
    expect(state?.updatedAt).toBe(Date.UTC(2026, 8, 20, 10));
    expect(state?.version).toBe(0);
  });

  test('повторный save записи без updatedAt и version без изменений остаётся допустимым и сохраняет version 0', async () => {
    const row = legacyRow();
    const repo = await repoWith('legacy-resave.json', [row]);
    const loaded = await repo.findById(row.uuid);
    if (!loaded) throw new Error('запись не найдена');

    await repo.save(loaded);

    expect((await repo.findById(row.uuid))?.snapshot().version).toBe(0);
    const raw = (await Bun.file(
      path('legacy-resave.json'),
    ).json()) as ReviewCampaignState[];
    expect(raw.filter((r) => r.uuid === row.uuid)).toHaveLength(1);
    expect(raw).toHaveLength(1);
  });

  test('save новой кампании рядом с записями старого формата не теряет существующие', async () => {
    const rows = [
      legacyRow(),
      legacyRow({
        scopeId: IDS.scope2,
        subjectId: IDS.bob,
        participants: [IDS.alice],
      }),
    ];
    const repo = await repoWith('legacy-save-new.json', rows);

    await repo.save(make({ scopeId: IDS.scope2, subjectId: IDS.carol }));

    for (const row of rows) {
      expect((await repo.findById(row.uuid))?.uuid).toBe(row.uuid);
    }
  });
});

describe('ReviewCampaignJsonRepo: невалидная запись (строгий разбор)', () => {
  test('битая запись — ValiError на чтении и записи, файл не изменён (мягкого пропуска нет)', async () => {
    const text = JSON.stringify([
      legacyRow(),
      { uuid: 'not-a-uuid', context: 'x' },
    ]);
    await Bun.write(path('broken.json'), text);
    const repo = new ReviewCampaignJsonRepo(path('broken.json'));

    await expect(repo.findBySubject(IDS.scope, IDS.bob)).rejects.toBeInstanceOf(
      ValiError,
    );
    await expect(
      repo.findActiveBySubject(IDS.alice, T0),
    ).rejects.toBeInstanceOf(ValiError);
    await expect(
      repo.save(make({ subjectId: IDS.bob })),
    ).rejects.toBeInstanceOf(ValiError);

    expect(await Bun.file(path('broken.json')).text()).toBe(text);
  });

  test('файла нет — пусто, поиск не падает и файл не создаёт', async () => {
    const repo = new ReviewCampaignJsonRepo(path('absent.json'));
    expect(await repo.findBySubject(IDS.scope, IDS.alice)).toBeUndefined();
    expect(await repo.findActiveBySubject(IDS.alice, T0)).toEqual([]);
    expect(await Bun.file(path('absent.json')).exists()).toBe(false);
  });
});
