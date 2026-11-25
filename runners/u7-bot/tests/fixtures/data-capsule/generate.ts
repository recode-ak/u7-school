/**
 * Генератор капсулы данных: боевой сборкой бота (`BridgeWorld`) во временном
 * `DB_DIR` пишет беседу школы, сессию старого механизма, лог операций и историю
 * прогона Job — и копирует их в `db/`.
 * Запуск: `bun runners/u7-bot/tests/fixtures/data-capsule/generate.ts`; если
 * капсула уже есть — отказ, перезапись только с `--overwrite` (README.md).
 */
import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { TEST_SCHOOL, U7App } from '@u7-scl/assembly';
import { ConsoleLogger, LogLevel } from '@u7-scl/core/shared';
import { VisitorId } from '../../../src/core/visitor-id';
import { OPEN_SCHOOL_BOT_CONVERSATIONS } from '../../../src/ui/bot/open-school-bot.const';
import { BridgeWorld, buttonData } from '../../helpers/bridge-world';
import { TestClock } from '../../helpers/test-clock';

/** Гость мира `core-education`: беседа школы (`dmg-ui`) открыта на отзывах. */
const SCHOOL_TG = 1001;
/** Кандидат мира: старый механизм на карточке курса каталога. */
const LEGACY_TG = 1002;
const DIALOGS_AT = Date.UTC(2026, 10, 25, 18, 30);
/** За 10 мс до 19:00 UTC: `inactivitySweep` (ежедневно в 19:00) стартует через 10 мс. */
const JOB_AT = Date.UTC(2026, 10, 25, 18, 59, 59, 990);
const JOB_RUNS = 'jobs/last-runs.json';
const JOB_WAIT_MS = 5000;

const OUT = join(import.meta.dir, 'db');
const TELEGRAM_FILE = join(import.meta.dir, 'telegram.json');

if (
  (existsSync(OUT) || existsSync(TELEGRAM_FILE)) &&
  !process.argv.includes('--overwrite')
) {
  console.error(
    'Капсула уже есть (db/ или telegram.json) — это снимок формата кода 0.5.0, ' +
      'генератор её не перезаписывает.\n' +
      'Если капсула не читается, исправляют код, а не капсулу (README.md). ' +
      'Перезапись — только решением человека: добавь флаг --overwrite.',
  );
  process.exit(1);
}

// Как `scripts/test-preload.ts`: тихий лог, ключ посетителя тестов.
ConsoleLogger.defaultLevel = LogLevel.WARN;
VisitorId.install('test-bot-token');

// Воспроизводимость: UUID (запросы, следы) и случайные эпохи ссылок беседы — счётчики.
let uuids = 0;
crypto.randomUUID = () =>
  `00000000-0000-4000-8000-${(++uuids).toString(16).padStart(12, '0')}`;
let seed = 1;
crypto.getRandomValues = <T extends ArrayBufferView | null>(array: T): T => {
  if (array instanceof Uint32Array) {
    for (let i = 0; i < array.length; i++) {
      seed = (seed * 1_103_515_245 + 12_345) >>> 0;
      array[i] = seed;
    }
  }
  return array;
};

const clock = new TestClock(DIALOGS_AT);
const world = await BridgeWorld.create('data-capsule');
let app: U7App | undefined;
try {
  const school = world.person(SCHOOL_TG);
  await school.say('/start');
  const menu = school.last();
  await school.tap(buttonData(menu, '🏫 Школа'), menu.message_id);
  await school.press('💬 Отзывы');

  const legacy = world.person(LEGACY_TG);
  await legacy.say('/start');
  await legacy.press('📖 Курсы');

  const dbDir = world.conversations.slice(
    0,
    -OPEN_SCHOOL_BOT_CONVERSATIONS.length - 1,
  );

  // Прогон Job планировщиком приложения, как в `main.ts`: `app.start()`.
  clock.set(JOB_AT);
  app = new U7App(
    {
      mode: 'test',
      dbDir,
      communityGroup: TEST_SCHOOL.communityGroup,
      studentGroup: TEST_SCHOOL.studentGroup,
      mentors: [...TEST_SCHOOL.mentors],
    },
    { logger: new ConsoleLogger(), jobStartDelayMs: 0 },
  );
  app.start();
  const deadline = Date.now() + JOB_WAIT_MS;
  while (!existsSync(join(dbDir, JOB_RUNS))) {
    if (Date.now() > deadline) throw new Error('Job не прогнался');
    await Bun.sleep(10);
  }

  await rm(OUT, { recursive: true, force: true });
  await mkdir(OUT, { recursive: true });
  for (const part of [
    OPEN_SCHOOL_BOT_CONVERSATIONS,
    'bot',
    'oplog',
    JOB_RUNS,
  ]) {
    await cp(join(dbDir, part), join(OUT, part), { recursive: true });
  }

  // Сторона Telegram: что видят собеседники — тест кладёт это в подставной порт.
  const chats = Object.fromEntries(
    [SCHOOL_TG, LEGACY_TG].map((tg) => [tg, world.person(tg).lines()]),
  );
  await writeFile(TELEGRAM_FILE, `${JSON.stringify({ chats }, null, 2)}\n`);

  // Отступы JSON — под `biome`: читатели разбирают JSON, пробелы не формат.
  Bun.spawnSync(['bunx', 'biome', 'format', '--write', OUT]);

  const runs = await readFile(join(OUT, JOB_RUNS), 'utf8');
  console.log(`Капсула записана в ${OUT}; прогоны: ${runs.trim()}`);
} finally {
  app?.stop();
  await world.cleanup();
  clock.restore();
}
