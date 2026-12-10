import { describe, expect, it } from 'bun:test';
import { UserJsonRepo, type UserRepo } from '@u7-scl/be-user';
import {
  USER_NAME_DEFAULT,
  UserName,
  type UserView,
} from '@u7-scl/domain/user/contract';
import { useTempDir } from 'dmg-core/testing';
import * as v from 'valibot';
import { UserNamesMigration } from './user-names-migration';

const NOW = Date.UTC(2026, 11, 10);
const CREATED = Date.UTC(2026, 5, 1);

let counter = 0;
/** Полная запись пользователя; uuid и telegramId уникальны. */
const row = (overrides: Partial<UserView> = {}): UserView => {
  counter += 1;
  return {
    uuid: `00000000-0000-4000-8000-${String(counter).padStart(12, '0')}`,
    name: 'Иван',
    telegramId: 1000 + counter,
    roles: ['GUEST'],
    createdAt: CREATED,
    updatedAt: CREATED,
    version: 3,
    ...overrides,
  };
};

const given = row({ name: 'Мария', nameSource: 'given' });
const givenDrug = row({ name: 'друг', nameSource: 'given' });
const drug = row({ name: 'друг' });
const drugCapital = row({ name: 'Друг' });
const dot = row({ name: '.' });
const invisible = row({ name: '​' });
const suitable = row({ name: 'Ли' });
const alreadyDefault = row({ name: USER_NAME_DEFAULT, nameSource: 'default' });
const spaced = row({ name: 'Анна  Иванова' });
const atBefore = row({ name: '@Кайсар' });
const atAfter = row({ name: 'Аиша@' });
const emojiOnly = row({ name: '☘️🦊☘️' });
const letterAndDot = row({ name: 'А.' });

const getDir = useTempDir('user-names-migration-');

async function setup(rows: UserView[]) {
  const path = getDir().file('users.json');
  await Bun.write(path, JSON.stringify(rows));
  const repo = new UserJsonRepo(path);
  return { path, repo, migration: new UserNamesMigration(repo, () => NOW) };
}

const readRows = async (path: string) =>
  (await Bun.file(path).json()) as UserView[];

const byUuid = (rows: UserView[], uuid: string) =>
  rows.find((r) => r.uuid === uuid);

const uuids = (items: readonly { uuid: string }[]) =>
  items.map((c) => c.uuid).sort();

describe('UserNamesMigration.plan — класс записи', () => {
  it.each([
    { title: 'имя задано человеком', record: given },
    { title: '«друг» с given — выбор человека', record: givenDrug },
    { title: '«Друг» с заглавной — пригодное имя', record: drugCapital },
    { title: 'пригодное имя', record: suitable },
    { title: '«Без имени» с default', record: alreadyDefault },
  ])('$title — не в changes', async ({ record }) => {
    const { migration } = await setup([record]);
    const plan = await migration.plan();
    expect(plan.changes).toEqual([]);
  });

  it('прежнее имя по умолчанию «друг» — в changes с причиной', async () => {
    const { migration } = await setup([drug]);
    const plan = await migration.plan();
    expect(plan.changes).toHaveLength(1);
    expect(plan.changes[0]).toMatchObject({ uuid: drug.uuid, from: 'друг' });
    expect(plan.changes[0]?.reason).toBeString();
    expect(plan.changes[0]?.reason).not.toBe('');
  });

  it.each([
    { title: 'без букв', record: dot },
    { title: 'только невидимые символы', record: invisible },
  ])(
    'непригодное имя ($title) — в changes, причина — сообщение схемы',
    async ({ record }) => {
      const { migration } = await setup([record]);
      const plan = await migration.plan();
      const verdict = v.safeParse(UserName, record.name);
      expect(plan.changes).toEqual([
        {
          uuid: record.uuid,
          from: record.name,
          to: USER_NAME_DEFAULT,
          reason: verdict.issues?.[0]?.message ?? '',
        },
      ]);
      expect(plan.changes[0]?.reason).not.toBe('');
    },
  );

  it.each([
    { record: atBefore, to: 'Кайсар' },
    { record: atAfter, to: 'Аиша' },
  ])(
    'имя с @ и знаками ($record.name) — в changes, станет очищенным: $to',
    async ({ record, to }) => {
      const { migration } = await setup([record]);
      const plan = await migration.plan();
      expect(plan.changes).toHaveLength(1);
      expect(plan.changes[0]).toMatchObject({ uuid: record.uuid, to });
    },
  );

  it.each([
    { title: 'одни эмодзи', record: emojiOnly },
    { title: 'без знаков — одна буква', record: letterAndDot },
  ])(
    'без знаков имя всё ещё непригодно ($title) — станет «Без имени»',
    async ({ record }) => {
      const { migration } = await setup([record]);
      const plan = await migration.plan();
      expect(plan.changes[0]).toMatchObject({
        uuid: record.uuid,
        to: USER_NAME_DEFAULT,
      });
    },
  );

  it('пригодное имя, которое чистка изменила бы, — не в changes, перечислено в cleanable', async () => {
    const { migration } = await setup([spaced]);
    const plan = await migration.plan();
    expect(plan.changes).toEqual([]);
    expect(plan.cleanable).toEqual([
      { uuid: spaced.uuid, name: 'Анна  Иванова', cleaned: 'Анна Иванова' },
    ]);
  });

  it('счётчики плана: всего, задано человеком, пригодны (включая те, что чистка изменила бы)', async () => {
    const all = [
      given,
      givenDrug,
      drug,
      drugCapital,
      dot,
      invisible,
      suitable,
      alreadyDefault,
      spaced,
    ];
    const { migration } = await setup(all);
    const plan = await migration.plan();
    expect(plan.total).toBe(all.length);
    expect(plan.kept.given).toBe(2);
    expect(plan.kept.suitable).toBe(4);
  });

  it('plan ничего не пишет: байты файла те же', async () => {
    const { path, migration } = await setup([drug, dot, given, spaced]);
    const before = await Bun.file(path).text();
    await migration.plan();
    expect(await Bun.file(path).text()).toBe(before);
  });
});

describe('UserNamesMigration.apply', () => {
  const all = [given, drug, dot, invisible, suitable, spaced, alreadyDefault];
  const changed = [drug, dot, invisible];
  const untouched = [given, suitable, spaced, alreadyDefault];

  it('записи из changes: «Без имени», default, version+1, updatedAt = now; остальные поля целы', async () => {
    const { path, migration } = await setup(all);
    const result = await migration.apply(await migration.plan());
    expect(result).toMatchObject({ written: 3, stale: 0, failed: [] });
    const rows = await readRows(path);
    for (const before of changed) {
      expect(byUuid(rows, before.uuid)).toEqual({
        ...before,
        name: USER_NAME_DEFAULT,
        nameSource: 'default',
        version: before.version + 1,
        updatedAt: NOW,
      });
    }
  });

  it('остальные записи после apply равны исходным', async () => {
    const { path, migration } = await setup(all);
    await migration.apply(await migration.plan());
    const rows = await readRows(path);
    expect(rows).toHaveLength(all.length);
    for (const before of untouched) {
      expect(byUuid(rows, before.uuid)).toEqual(before);
    }
  });

  it('идемпотентность: повторный plan пуст, повторный apply не меняет байты', async () => {
    const { path, migration } = await setup(all);
    const firstPlan = await migration.plan();
    await migration.apply(firstPlan);
    const afterFirst = await Bun.file(path).text();

    expect((await migration.plan()).changes).toEqual([]);
    const second = await migration.apply(firstPlan);
    expect(second.written).toBe(0);
    expect(await Bun.file(path).text()).toBe(afterFirst);
  });

  it('очищенное имя: записано без знаков, nameSource не задан, version+1', async () => {
    const { path, migration } = await setup([atBefore]);
    const result = await migration.apply(await migration.plan());
    expect(result).toMatchObject({ written: 1, stale: 0, failed: [] });
    const after = byUuid(await readRows(path), atBefore.uuid);
    expect(after).toEqual({
      ...atBefore,
      name: 'Кайсар',
      version: atBefore.version + 1,
      updatedAt: NOW,
    });
    expect(after).not.toHaveProperty('nameSource');
  });

  it('отказ записи одной записи не мешает остальным: она в failed', async () => {
    const { path, repo } = await setup(all);
    const save: UserRepo['save'] = async (ar) => {
      if (ar.uuid === dot.uuid) throw new Error(`отказ записи ${ar.uuid}`);
      await repo.save(ar);
    };
    const failing: Pick<UserRepo, 'findAll' | 'findById' | 'save'> = {
      findAll: (filter) => repo.findAll(filter),
      findById: (uuid) => repo.findById(uuid),
      save,
    };
    const migration = new UserNamesMigration(failing, () => NOW);
    const result = await migration.apply(await migration.plan());
    expect(result.written).toBe(2);
    expect(result.failed).toHaveLength(1);
    expect(result.failed[0]?.uuid).toBe(dot.uuid);
    const rows = await readRows(path);
    expect(byUuid(rows, dot.uuid)).toEqual(dot);
    expect(byUuid(rows, drug.uuid)?.name).toBe(USER_NAME_DEFAULT);
    expect(byUuid(rows, invisible.uuid)?.name).toBe(USER_NAME_DEFAULT);
  });

  it('устаревший план: запись, ставшая given между plan и apply, не перезаписывается и считается в stale', async () => {
    const { path, migration } = await setup(all);
    const plan = await migration.plan();
    const renamed: UserView = {
      ...drug,
      name: 'Марина',
      nameSource: 'given',
      version: drug.version + 1,
    };
    await Bun.write(
      path,
      JSON.stringify(all.map((r) => (r.uuid === drug.uuid ? renamed : r))),
    );
    const result = await migration.apply(plan);
    expect(result).toMatchObject({ written: 2, stale: 1, failed: [] });
    expect(byUuid(await readRows(path), drug.uuid)).toEqual(renamed);
  });
});
