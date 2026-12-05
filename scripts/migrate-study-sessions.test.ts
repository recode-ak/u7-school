import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { seedWorldFixtures } from '../runners/u7-bot/tests/worlds';
import { NUR_UUID } from './_app';
import { type MigrateIo, run } from './migrate-study-sessions';

// Миграция занятий (Р-7) на свежем мире: пять записей, у `f0f0f0f0…` —
// пройденный шаг без занятий, как у записи 0.9.0 (`givenLegacyProgress`). Правила восстановления проверяет
// `StudentAr.reconstructSessions`, состав отчёта и регистрацию записей — тесты
// UC; здесь — поток скрипта: предпросмотр, подтверждение, применение, отказы.

const WITH_STEPS = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
type Row = {
  uuid: string;
  version: number;
  studySessions?: unknown[];
  [key: string]: unknown;
};

let dir: string;
const studentsFile = () => join(dir, 'streams/students.json');
const readText = () => Bun.file(studentsFile()).text();
const readRows = async () => JSON.parse(await readText()) as Row[];

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'migrate-sessions-'));
  // Свой свежий мир: dev-мир `data/fixtures` меняется ручной проверкой.
  await seedWorldFixtures({ targetDir: dir, force: true });
  await givenLegacyProgress();
  // Фикстуры без администратора: скрипт работает от имени Nur.
  await setNur(['ADMIN', 'MENTOR']);
});

/** Запись 0.9.0: первый шаг пройден, второй выдан, занятий ещё нет. */
async function givenLegacyProgress() {
  const rows = await readRows();
  const row = rows.find((r) => r.uuid === WITH_STEPS);
  const steps = row?.steps as
    | { stepId: string; issuedAt: number }[]
    | undefined;
  const first = steps?.[0];
  if (!row || !first) throw new Error('в мире нет записи с выданным шагом');
  const completedAt = first.issuedAt + 30 * 60_000;
  const next = 'd1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1';
  row.steps = [
    { ...first, status: 'completed', completedAt },
    { stepId: next, status: 'issued', issuedAt: completedAt },
  ];
  row.currentStepId = next;
  delete row.studySessions;
  await Bun.write(studentsFile(), JSON.stringify(rows, null, 2));
}
afterEach(() => rm(dir, { recursive: true, force: true }));

async function setNur(roles: string[]) {
  const usersFile = join(dir, 'users/users.json');
  const users = (
    (await Bun.file(usersFile).json()) as { uuid: string }[]
  ).filter((u) => u.uuid !== NUR_UUID);
  users.push({
    uuid: NUR_UUID,
    name: 'Nur',
    telegramId: 1,
    roles,
    createdAt: Date.UTC(2026, 5, 25, 12),
  } as never);
  await Bun.write(usersFile, JSON.stringify(users));
}

function fakeIo(answers: string[] = []) {
  const out: string[] = [];
  const err: string[] = [];
  const asked: string[] = [];
  const io: MigrateIo = {
    log: (l) => out.push(l),
    error: (l) => err.push(l),
    prompt: (q) => {
      asked.push(q);
      return answers.shift() ?? null;
    },
  };
  return { io, out: () => out.join('\n'), err: () => err.join('\n'), asked };
}

const REPORT_LINE = 'записей 5, будет восстановлено 1, пропущено 4, занятий 1';

describe('migrate-study-sessions', () => {
  it('--dry-run: печатает число записей и занятий, примеры; students.json байт-в-байт прежний', async () => {
    const before = await readText();
    const { io, out, err, asked } = fakeIo();

    const code = await run(['--dry-run'], dir, io);

    expect(err()).toBe('');
    expect(code).toBe(0);
    expect(out()).toContain(REPORT_LINE);
    expect(out()).toContain('f0f0f0f0');
    expect(out()).toContain('данные НЕ изменены');
    expect(asked).toEqual([]);
    expect(await readText()).toBe(before);
  });

  it('применение с «y»: у записи с шагами появились занятия, версия +1, остальные записи не тронуты', async () => {
    const before = await readRows();
    const { io, out, err } = fakeIo(['y']);

    const code = await run([], dir, io);

    expect(err()).toBe('');
    expect(code).toBe(0);
    expect(out()).toContain(REPORT_LINE);
    const after = await readRows();
    const migrated = after.find((r) => r.uuid === WITH_STEPS);
    expect(migrated?.studySessions?.length).toBeGreaterThan(0);
    expect(migrated?.version).toBe(
      (before.find((r) => r.uuid === WITH_STEPS)?.version ?? 0) + 1,
    );
    expect(after.filter((r) => r.uuid !== WITH_STEPS)).toEqual(
      before.filter((r) => r.uuid !== WITH_STEPS),
    );
  });

  it.each([
    ['пустой ответ', ''],
    ['«n»', 'n'],
  ])('%s на подтверждение — «Отменено», файл не тронут', async (_, answer) => {
    const before = await readText();
    const { io, out } = fakeIo([answer]);

    const code = await run([], dir, io);

    expect(code).toBe(0);
    expect(out()).toContain('Отменено');
    expect(await readText()).toBe(before);
  });

  it('повторный запуск: «менять нечего», вопроса нет, файл не меняется', async () => {
    expect(await run([], dir, fakeIo(['y']).io)).toBe(0);
    const applied = await readText();
    const again = fakeIo();

    const code = await run([], dir, again.io);

    expect(code).toBe(0);
    expect(again.out()).toContain('менять нечего');
    expect(again.asked).toEqual([]);
    expect(await readText()).toBe(applied);
  });

  it('нечитаемая запись в файле: «файл содержит нечитаемую запись», код 1, файл не тронут', async () => {
    const rows = await readRows();
    await Bun.write(studentsFile(), JSON.stringify([...rows, { uuid: 'x' }]));
    const before = await readText();
    const { io, err, asked } = fakeIo(['y']);

    const code = await run([], dir, io);

    expect(code).toBe(1);
    expect(err()).toContain('файл содержит нечитаемую запись');
    expect(asked).toEqual([]);
    expect(await readText()).toBe(before);
  });

  it('неизвестный флаг: код 1, без записи', async () => {
    const before = await readText();
    const { io, err } = fakeIo(['y']);

    const code = await run(['--dryrun'], dir, io);

    expect(code).toBe(1);
    expect(err()).toContain('--dryrun');
    expect(await readText()).toBe(before);
  });

  it('позиционный аргумент — отказ, код 1, без записи', async () => {
    const before = await readText();
    const { io, err, asked } = fakeIo(['y']);

    const code = await run(['y'], dir, io);

    expect(code).toBe(1);
    expect(err()).toContain('y');
    expect(asked).toEqual([]);
    expect(await readText()).toBe(before);
  });

  it('битая запись в другом файле данных миграцию не блокирует', async () => {
    // Контрольное чтение видит порчу `wish/wishes.json`, но миграции нужны
    // только записи студентов — отказ не её
    await Bun.write(
      join(dir, 'wish/wishes.json'),
      JSON.stringify([{ uuid: 'x' }]),
    );
    const before = await readText();
    const { io, out, err } = fakeIo(['y']);

    const code = await run(['--dry-run'], dir, io);

    expect(err()).toBe('');
    expect(code).toBe(0);
    expect(out()).toContain(REPORT_LINE);
    expect(await readText()).toBe(before);
  });

  it('не администратор: отказ policy ACCESS_DENIED, код 1, файл не тронут', async () => {
    await setNur(['MENTOR']);
    const before = await readText();
    const { io, err } = fakeIo(['y']);

    const code = await run([], dir, io);

    expect(code).toBe(1);
    expect(err()).toContain('ACCESS_DENIED');
    expect(await readText()).toBe(before);
  });
});
