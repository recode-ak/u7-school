import { describe, expect, it, mock } from 'bun:test';
import { join } from 'node:path';
import { DATA_FILES } from '@u7-scl/assembly';

import { USER_NAME_DEFAULT, type UserView } from '@u7-scl/domain/user/contract';
import { useTempDir } from 'dmg-core/testing';
import { MigrateUserNamesCli } from './migrate-user-names';
import type { MigrationIo } from './user-names-migration.types';

const NOW = Date.UTC(2026, 11, 10);
const CREATED = Date.UTC(2026, 5, 1);
const SECRET_TELEGRAM_ID = 70707070;

const drug: UserView = {
  uuid: 'aaaaaaaa-0000-4000-8000-000000000001',
  name: 'друг',
  telegramId: SECRET_TELEGRAM_ID,
  nick: 'secret_nick',
  roles: ['GUEST'],
  createdAt: CREATED,
  updatedAt: CREATED,
  version: 2,
};
const dot: UserView = {
  uuid: 'bbbbbbbb-0000-4000-8000-000000000002',
  name: '.',
  telegramId: 2,
  roles: ['GUEST'],
  createdAt: CREATED,
  updatedAt: CREATED,
  version: 2,
};
const suitable: UserView = {
  uuid: 'cccccccc-0000-4000-8000-000000000003',
  name: 'Ли',
  telegramId: 3,
  roles: ['GUEST'],
  createdAt: CREATED,
  updatedAt: CREATED,
  version: 2,
};

const getDir = useTempDir('migrate-user-names-');

/** Каталог данных: `users.json` и посторонний файл, который сухой прогон тоже не должен тронуть. */
async function setup() {
  const dir = getDir().path;
  await Bun.write(
    join(dir, DATA_FILES.user),
    JSON.stringify([drug, dot, suitable]),
  );
  await Bun.write(join(dir, DATA_FILES.course), JSON.stringify([]));
  return dir;
}

/** Пути и байты всех файлов каталога. */
async function snapshot(dir: string): Promise<Record<string, string>> {
  const files: Record<string, string> = {};
  for await (const path of new Bun.Glob('**/*').scan({
    cwd: dir,
    onlyFiles: true,
  })) {
    files[path] = await Bun.file(join(dir, path)).text();
  }
  return files;
}

function makeIo(answers: (string | null)[] = []) {
  const out: string[] = [];
  const err: string[] = [];
  const prompt = mock<MigrationIo['prompt']>(() => answers.shift() ?? null);
  const io: MigrationIo = {
    log: (line) => out.push(line),
    error: (line) => err.push(line),
    prompt,
  };
  return { out, err, prompt, cli: new MigrateUserNamesCli(io, () => NOW) };
}

const readRows = async (dir: string) =>
  (await Bun.file(join(dir, DATA_FILES.user)).json()) as UserView[];

describe('MigrateUserNamesCli — --dry-run', () => {
  it('печатает отчёт и не меняет ни один файл каталога; вопроса нет', async () => {
    const dir = await setup();
    const before = await snapshot(dir);
    const { cli, out, prompt } = makeIo();

    const code = await cli.run(['--dry-run'], dir);

    const report = out.join('\n');
    expect(code).toBe(0);
    expect(out[0]).toContain(dir);
    expect(report).toContain(drug.uuid.slice(0, 8));
    expect(report).toContain(JSON.stringify('друг'));
    expect(report).toContain(USER_NAME_DEFAULT);
    expect(report).toContain('DRY-RUN');
    expect(prompt).not.toHaveBeenCalled();
    expect(await snapshot(dir)).toEqual(before);
  });

  it('Telegram ID и ник в отчёт не попадают', async () => {
    const dir = await setup();
    const { cli, out, err } = makeIo();
    await cli.run(['--dry-run'], dir);
    const printed = [...out, ...err].join('\n');
    expect(printed).not.toContain(String(SECRET_TELEGRAM_ID));
    expect(printed).not.toContain('secret_nick');
  });
});

describe('MigrateUserNamesCli — применение', () => {
  it('ответ y: записи изменены; повторный запуск — «Менять нечего.», вопроса нет, байты те же', async () => {
    const dir = await setup();
    const first = makeIo(['y']);

    expect(await first.cli.run([], dir)).toBe(0);

    expect(first.prompt).toHaveBeenCalledTimes(1);
    expect(first.out.join('\n')).toContain('Записано: 2');
    const rows = await readRows(dir);
    for (const before of [drug, dot]) {
      expect(rows.find((r) => r.uuid === before.uuid)).toMatchObject({
        name: USER_NAME_DEFAULT,
        nameSource: 'default',
        version: before.version + 1,
        updatedAt: NOW,
      });
    }
    expect(rows.find((r) => r.uuid === suitable.uuid)?.name).toBe('Ли');

    const afterFirst = await snapshot(dir);
    const second = makeIo(['y']);
    expect(await second.cli.run([], dir)).toBe(0);
    expect(second.out.join('\n')).toContain('Менять нечего.');
    expect(second.prompt).not.toHaveBeenCalled();
    expect(await snapshot(dir)).toEqual(afterFirst);
  });

  it.each([
    { title: 'ответ n', answer: 'n' },
    { title: 'ввода нет (null)', answer: null },
  ])('$title — «Отменено.», байты те же', async ({ answer }) => {
    const dir = await setup();
    const before = await snapshot(dir);
    const { cli, out } = makeIo([answer]);

    const code = await cli.run([], dir);

    expect(code).toBe(0);
    expect(out.join('\n')).toContain('Отменено.');
    expect(await snapshot(dir)).toEqual(before);
  });
});

describe('MigrateUserNamesCli — флаги', () => {
  it('неизвестный флаг — код 1, вопроса нет, байты те же', async () => {
    const dir = await setup();
    const before = await snapshot(dir);
    const { cli, prompt } = makeIo(['y']);

    const code = await cli.run(['--yes'], dir);

    expect(code).toBe(1);
    expect(prompt).not.toHaveBeenCalled();
    expect(await snapshot(dir)).toEqual(before);
  });
});
