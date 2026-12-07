import { readFile } from 'node:fs/promises';
import {
  appClock,
  ConsoleLogger,
  clockOffset,
  FileReplayStore,
  type Logger,
  LogLevel,
  now,
  setGlobalLogger,
  U7App,
} from '@u7-scl/assembly';
import { Trace } from 'dmg-core/app';
import { TELEGRAM_ALLOWED_UPDATES, TelegramLinks } from 'dmg-ui/tg-bot';
import { webhookCallback } from 'grammy';
import type { DevPersonaPanel } from '../scripts/dev-persona';
import { createBot } from './bot';
import { TransitionBridge } from './bridge/transition-bridge';
import { loadConfig, schoolListsOf } from './config';
import { VisitorId } from './core/visitor-id';
import { createUiApp } from './create-ui-app';
import { BotCommandMenu } from './infra/bot-command-menu';
import { BotTransport } from './infra/bot-transport';
import { JsonBotSessionRepo } from './infra/json-bot-session-repo';
import { LogLevelCommand } from './infra/log-level-command';
import { CompositeLogger, FileLogger, TelegramLogger } from './infra/logger';
import { StartGuard } from './infra/start-guard';
import { TelegramGroupSetup } from './infra/telegram-group-setup';
import { TelegramWebhook } from './infra/telegram-webhook';
import { FileConversationStore } from './ui/file-conversation-store';
import { FileLinkStore } from './ui/file-link-store';
import { GrammyBotApi } from './ui/grammy-bot-api';
import { OpenSchoolBot } from './ui/open-school-bot';
import {
  OPEN_SCHOOL_BOT_CONVERSATIONS,
  OPEN_SCHOOL_BOT_LINKS,
} from './ui/open-school-bot.const';

/** Потолок тела вебхука: апдейт Telegram много меньше. */
const WEBHOOK_MAX_BODY_BYTES = 1024 * 1024;

const config = loadConfig(process.env);

// ══ Инициализация логгера ══
const consoleLogger = new ConsoleLogger();
consoleLogger.setLogLevel(LogLevel.DEBUG);

const loggersList: Logger[] = [consoleLogger];

// В dev-режиме дублируем лог в dbDir/bot.log для автономной диагностики агентом
if (config.mode === 'development') {
  loggersList.push(new FileLogger(`${config.dbDir}/bot.log`));
}

const loggers: CompositeLogger = new CompositeLogger(loggersList);
setGlobalLogger(loggers);

// TelegramLogger создадим после createBot, но пока есть только consoleLogger
const logger = loggers;

// ══ Логирование активного тестового мира (при наличии world.json в dbDir) ══
try {
  const worldRaw = await readFile(`${config.dbDir}/world.json`, 'utf-8');
  const worldManifest = JSON.parse(worldRaw);
  if (worldManifest?.name && worldManifest?.hash) {
    logger.info(
      'main',
      `[world] Активный мир: ${worldManifest.name} (хеш: ${worldManifest.hash})`,
    );
  }
} catch {
  // На проде или без тестового мира — файла нет, это ожидаемо
}

// Посетитель в следе вызова — HMAC от Telegram ID с ключом из токена (D-86).
VisitorId.install(config.botToken);
const bot = createBot(config.botToken);

// Отсев повторов команд DMG (D-56) переживает рестарт: Telegram повторно
// доставляет апдейт, не дождавшись ответа упавшего процесса.
const replay = await FileReplayStore.open({
  dir: `${config.dbDir}/replay`,
  clock: appClock,
});
// Корень сборки (D-50): окружение — простые данные из конфига (ARC-09).
const app = new U7App(
  {
    mode: config.mode,
    dbDir: config.dbDir,
    communityGroup: {
      id: config.communityGroupId,
      url: config.communityGroupUrl,
    },
    studentGroup: {
      id: config.studentGroupId,
      inviteUrl: config.studentGroupInvite,
    },
    replay,
  },
  // Списки школы вне production — для ручной проверки, НЕ УДАЛЯТЬ
  // (`schoolListsOf`, config.ts); в production порт не передаётся.
  { logger, school: schoolListsOf(config) },
);
if (
  config.mode === 'production' &&
  (config.schoolMentors || config.schoolOrganizers)
) {
  logger.warn(
    'main',
    'SCHOOL_MENTOR_IDS / SCHOOL_ORGANIZER_IDS в production не действуют: списки школы — в коде сборки (school.ts); удали переменные из окружения',
  );
}
// Контроллер, выходы и диспетчер — над одними передачами: мост перехода.
const bridge = new TransitionBridge();
const uiBundle = await createUiApp(app, {
  botAdminUuid: config.botAdminUuid,
  adminTelegramIds: config.adminTelegramIds,
  schoolController: bridge.schoolController,
  streamController: bridge.streamController,
  courseController: bridge.courseController,
  peerReviewController: bridge.peerReviewController,
  learningController: bridge.learningController,
  mentorController: bridge.mentorController,
});

// ══ BotTransport — единый слой Grammy ↔ UiApp (контракт «Диалог и Экран») ══
// Сессии и shortId-мапа переживают рестарт (JsonBotSessionRepo, трек
// bot-ui-session-persist): старые кнопки остаются нажимаемыми, диалоги
// продолжаются. Запись — синхронно после каждого обработанного апдейта.
const botSessionRepo = new JsonBotSessionRepo(
  `${config.dbDir}/bot/sessions.json`,
  `${config.dbDir}/bot/short-ids.json`,
);
// ══ Dev-режим: подмена личности на входе транспорта ══
// «Театр одного актёра»: все роли фикстурного мира — один человек.
// Логика — в scripts/dev-persona.ts (вне прод-пути): подключается
// динамическим импортом и только при DEV_TELEGRAM_ID вне production.
// Прод-путь кода подмены не содержит; утечка DEV_TELEGRAM_ID в
// прод-env ничего не активирует (guard по NODE_ENV).
// Часы тестового мира (`/clock`) — только при `world.json` в каталоге данных:
// сохранённый сдвиг применяется до старта заданий.
let devPanel: DevPersonaPanel | null = null;
let devClockText: string | null = null;
if (config.devTelegramId && process.env.NODE_ENV !== 'production') {
  const { createDevPersonaPanel } = await import('../scripts/dev-persona');
  const { DevClock } = await import('../scripts/dev-clock');
  const devClock = DevClock.load(`${config.dbDir}/world.json`, clockOffset);
  devClockText = devClock?.statusText() ?? null;
  if (devClockText) logger.info('main', devClockText);
  devPanel = createDevPersonaPanel(
    config.devTelegramId,
    devClock ? [devClock] : [],
  );
}

const transport = new BotTransport(
  uiBundle.uiApp,
  devPanel ? devPanel.wrapApi(bot.api) : bot.api,
  botSessionRepo,
);

// ══ Новая половина бота (dmg-ui): сборка без приёма апдейтов ══
// Беседы и порт Bot API собираются при старте — ошибки сборки видны сразу.
await new StartGuard(logger).run('bot.init', () => bot.init());
// Меню команд: область «по умолчанию» снимается, список личных чатов — после сборки бота.
await new BotCommandMenu(bot.api, logger).clear();
// Настройки группы студентов для Job проверки (форум, история для новичков):
// проблемы — предупреждение в лог и напоминание организаторам при каждом старте.
app.groupSetup.bind(
  new TelegramGroupSetup(bot.api, app.school.studentGroup.id),
);
const openSchoolApi = new GrammyBotApi(bot.api);
const openSchoolBot = new OpenSchoolBot({
  app,
  school: app.school,
  api: bridge.botApi(
    devPanel ? devPanel.wrapBotApi(openSchoolApi) : openSchoolApi,
  ),
  bot: bot.botInfo.id,
  store: new FileConversationStore(
    `${config.dbDir}/${OPEN_SCHOOL_BOT_CONVERSATIONS}`,
  ),
  logger,
  botAdminUuid: config.botAdminUuid,
  exits: bridge.exits,
  // Имя бота — из `getMe` после `bot.init()`, не из конфига.
  links: {
    store: new FileLinkStore(`${config.dbDir}/${OPEN_SCHOOL_BOT_LINKS}`),
    url: TelegramLinks.url(bot.botInfo.username),
  },
});

await openSchoolBot.publishMenu();

// Персистентность: восстановление ДО запуска polling/webhook.
// Битый файл — fail-fast (JsonFileRepoError): падение старта с явной
// ошибкой, никаких молчаливых пересозданий.
await transport.restore();

// ══ Жизненный цикл: init → start ══
// transport передаётся отдельным аргументом (ProactiveSender).
uiBundle.uiApp.init(uiBundle.resolve, transport);
uiBundle.uiApp.start(); // подписки стори на доменные события — раньше старта job'ов
openSchoolBot.start(); // подписки уведомлений dmg-ui — там же

// ══ Старт периодических заданий (Job) ══
// Ошибка одиночного прогона логируется внутри планировщика, процесс не падает.
app.start();

// ══ TelegramLogger — только если указаны adminTelegramIds ══
if (config.adminTelegramIds.length > 0) {
  if (!config.loggerBotToken) {
    throw new Error(
      'LOGGER_BOT_TOKEN обязателен, когда указаны ADMIN_TELEGRAM_IDS',
    );
  }
  // Создаём отдельный bot только для TelegramLogger (он не запущен, только API)
  const loggerBot = createBot(config.loggerBotToken);
  const telegramLogger = new TelegramLogger(loggerBot, config.adminTelegramIds);
  // INFO в Telegram — только от явно разрешённых источников
  telegramLogger.setSourceLevel('main', LogLevel.INFO);
  telegramLogger.setSourceLevel('top-menu', LogLevel.INFO);
  loggers.addLogger(telegramLogger);
  loggers.info(
    'main',
    `TelegramLogger настроен для ${config.adminTelegramIds.length} админов`,
  );
}

// ══ Верификация бота при старте ══
const adminSubject = (
  await app.callers.resolve(
    config.botAdminUuid,
    Trace.fromRequest({ requestId: crypto.randomUUID() }),
  )
).subject();
if (adminSubject === undefined) {
  throw new Error(
    `BOT_ADMIN_UUID не найден: пользователь ${config.botAdminUuid} не существует`,
  );
}
if (!adminSubject.isAdmin()) {
  throw new Error(
    `BOT_ADMIN_UUID имеет недостаточные права: у пользователя ${config.botAdminUuid} нет роли ADMIN`,
  );
}
logger.info('main', 'Верификация бота пройдена: ADMIN подтверждён');

// ══ Диспетчер апдейтов раньше маршрутов старого механизма (мост перехода) ══
// Маршруты (личные чаты, события групп, catch) ставит сам мост; dev-режим:
// перехват /persona и подмена автора — до транспорта.
new LogLevelCommand({
  adminTelegramIds: config.adminTelegramIds,
  logger,
}).install(bot);
bridge.install(bot, {
  legacy: transport,
  openSchool: openSchoolBot,
  communityChat: String(app.school.communityGroup.id),
  studentChat: String(app.school.studentGroup.id),
  logger,
  routesLogger: logger,
  ...(devPanel ? { devPanel } : {}),
});

// ══ Запуск: polling или webhook ══
let server: ReturnType<typeof Bun.serve> | undefined;
if (config.botMode === 'webhook') {
  const webhookUrl = config.webhookUrl;
  if (!webhookUrl) {
    throw new Error('WEBHOOK_URL обязателен при BOT_MODE=webhook');
  }

  const webhookSecret = config.webhookSecret;
  if (!webhookSecret) {
    throw new Error('WEBHOOK_SECRET обязателен при BOT_MODE=webhook');
  }

  const fullWebhookUrl = `${webhookUrl.replace(/\/+$/, '')}${config.webhookPath}`;
  const webhook = new TelegramWebhook({
    url: fullWebhookUrl,
    path: config.webhookPath,
    secret: webhookSecret,
    logger,
  });
  await webhook.install(bot.api);
  logger.info('main', `Webhook установлен: ${fullWebhookUrl}`);

  const handler = webhookCallback(bot, 'bun');

  server = Bun.serve({
    hostname: '127.0.0.1',
    port: config.webhookPort,
    maxRequestBodySize: WEBHOOK_MAX_BODY_BYTES,
    fetch: (req) => webhook.fetch(req, handler),
  });

  logger.info(
    'main',
    `Бот запущен в режиме webhook на порту ${config.webhookPort}`,
  );
} else {
  bot.start({ allowed_updates: [...TELEGRAM_ALLOWED_UPDATES] });
  logger.info('main', 'Бот запущен в режиме polling');
}

// ══ Dev-режим: список персон — приветствием в чат ══
if (devPanel && config.devTelegramId) {
  const clockText = devClockText
    ? `\n\n${devClockText} Перевести вперёд: /clock +46m`
    : '';
  const hello = `🎭 Dev-режим подмены личности активен.\n\n${devPanel.listText()}${clockText}`;
  // В чат бота — исходный api (не обёрнутый редиректом персон)
  await bot.api.sendMessage(config.devTelegramId, hello).catch(() => {
    logger.warn(
      'main',
      'Не удалось прислать приветствие dev-режима (напиши боту /start)',
    );
  });
}

// ══ Graceful shutdown: SIGINT / SIGTERM ══
// Обёртки запуска (bun run и т.п.) дублируют сигнал: одиночный Ctrl+C
// доходит дважды — напрямую от терминала + пересылка от обёртки.
// Дубликат в первые FORCE_EXIT_MS игнорируем; сигнал спустя паузу
// (реальное второе нажатие при зависшем shutdown) — форс-выход.
const FORCE_EXIT_MS = 2000;
let shuttingDown = false;
let firstSignalAt = 0;
async function shutdown(signal: string): Promise<void> {
  const currentMs = now().getTime();
  if (shuttingDown) {
    if (currentMs - firstSignalAt < FORCE_EXIT_MS) {
      logger.debug('main', `Дубликат ${signal} — игнорирую, graceful уже идёт`);
      return;
    }
    // Повторный сигнал спустя паузу — немедленный выход (не ждём зависших операций)
    logger.warn('main', `Повторный ${signal} — немедленный выход`);
    process.exit(1);
  }
  shuttingDown = true;
  firstSignalAt = currentMs;
  logger.info('main', `Получен ${signal} — graceful shutdown`);

  try {
    // 1. UI: отписка стори от доменных событий
    uiBundle.uiApp.stop();
    // 2. API: остановка периодических заданий
    app.stop();
    // 3. Новая половина бота: отписка уведомлений, затем беседы
    await openSchoolBot.close();
    // 4. Транспорт бота
    if (config.botMode === 'webhook') {
      server?.stop(true);
    } else {
      await bot.stop();
    }
  } catch (err) {
    logger.error('main', `Ошибка при завершении: ${String(err)}`);
  }

  logger.info('main', 'Graceful shutdown завершён');
  process.exit(0);
}
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
