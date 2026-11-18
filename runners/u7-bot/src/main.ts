import { readFile } from 'node:fs/promises';
import { appClock, FileReplayStore, U7App } from '@u7-scl/app';
import {
  ConsoleLogger,
  type Logger,
  LogLevel,
  now,
  serializeError,
  setGlobalLogger,
} from '@u7-scl/core/shared';
import { Trace } from 'dmg-core/app';
import { TELEGRAM_ALLOWED_UPDATES } from 'dmg-ui/tg-bot';
import { webhookCallback } from 'grammy';
import type { DevPersonaPanel } from '../scripts/dev-persona';
import { createBot } from './bot';
import { loadConfig } from './config';
import { VisitorId } from './core/visitor-id';
import { createUiApp } from './create-ui-app';
import { BotTransport } from './infra/bot-transport';
import { JsonBotSessionRepo } from './infra/json-bot-session-repo';
import { CompositeLogger, FileLogger, TelegramLogger } from './infra/logger';
import { StartGuard } from './infra/start-guard';
import { TelegramWebhook } from './infra/telegram-webhook';
import { FileConversationStore } from './ui/bot/file-conversation-store';
import { GrammyBotApi } from './ui/bot/grammy-bot-api';
import { OpenSchoolBot } from './ui/bot/open-school-bot';
import { OPEN_SCHOOL_BOT_CONVERSATIONS } from './ui/bot/open-school-bot.const';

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
    mentors: config.schoolMentors,
    replay,
  },
  { logger },
);
const uiBundle = await createUiApp(app, {
  botAdminUuid: config.botAdminUuid,
  adminTelegramIds: config.adminTelegramIds,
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
let devPanel: DevPersonaPanel | null = null;
if (config.devTelegramId && process.env.NODE_ENV !== 'production') {
  const { createDevPersonaPanel } = await import('../scripts/dev-persona');
  devPanel = createDevPersonaPanel(config.devTelegramId);
}

const transport = new BotTransport(
  uiBundle.uiApp,
  devPanel ? devPanel.wrapApi(bot.api) : bot.api,
  botSessionRepo,
);

// ══ Новая половина бота (dmg-ui): сборка без приёма апдейтов ══
// Беседы и порт Bot API собираются при старте — ошибки сборки видны сразу.
await StartGuard.run(logger, 'bot.init', () => bot.init());
const openSchoolApi = new GrammyBotApi(bot.api);
const openSchoolBot = new OpenSchoolBot({
  app,
  school: app.school,
  api: devPanel ? devPanel.wrapBotApi(openSchoolApi) : openSchoolApi,
  bot: bot.botInfo.id,
  store: new FileConversationStore(
    `${config.dbDir}/${OPEN_SCHOOL_BOT_CONVERSATIONS}`,
  ),
  logger,
  botAdminUuid: config.botAdminUuid,
});

// Персистентность: восстановление ДО запуска polling/webhook.
// Битый файл — fail-fast (JsonFileRepoError): падение старта с явной
// ошибкой, никаких молчаливых пересозданий.
await transport.restore();

// ══ Жизненный цикл: init → start ══
// transport передаётся отдельным аргументом (ProactiveSender).
uiBundle.uiApp.init(uiBundle.resolve, transport);
uiBundle.uiApp.start(); // подписки стори на доменные события — раньше старта job'ов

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

// ══ Приватные чаты — через filter ══
const privateBot = bot.filter((ctx) => ctx.chat?.type === 'private');

// ══ Обработчик ошибок — только для приватных обработчиков ══
privateBot.use(async (ctx, next) => {
  try {
    await next();
  } catch (err) {
    logger.error('bot', 'Непредвиденная ошибка в обработчике', {
      ...serializeError(err),
      updateId: ctx.update.update_id,
    });
    await ctx
      .reply('Произошла внутренняя ошибка. Попробуйте позже.')
      .catch(() => {});
  }
});

// ══ Регистрация обработчиков: единый message:text + callback ══
// Слэш-команды перехватываются транспортом по `/`-префиксу (ФР-4) и
// уходят трёхуровневым pipe uiApp: /start — uiApp напрямую (гость →
// welcome из menuButtons), прочее — pipe контроллеров (активный первым)
// → дефолты u7 (help/cancel/unknown). /log_level — app-контроллер.
// Поимённой grammy-регистрации команд нет.
// ══ Dev-режим: перехват /persona + подмена автора ДО транспорта ══
// Вся логика — внутри панели (scripts/dev-persona.ts): команда
// переключает персону и в домен не уходит.
devPanel?.installCommandInterceptor(privateBot);

privateBot.on('callback_query:data', (ctx) => transport.handleCallback(ctx));
privateBot.on('message:text', (ctx) => transport.handleMessage(ctx));

// ══ События групп: вход/выход участников и членство бота (Q-01/Q-02) ══
// Приходят из групп — регистрация на исходный bot, не на privateBot.
bot.on('chat_member', (ctx) => transport.handleChatMember(ctx));
bot.on('my_chat_member', (ctx) => transport.handleMyChatMember(ctx));

// ══ Глобальный catch — на исходный бот (ловит ошибки из всех веток) ══
bot.catch((err) => {
  logger.error('bot', 'Необработанная ошибка бота', { error: String(err) });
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
  const hello = `🎭 Dev-режим подмены личности активен.\n\n${devPanel.listText()}`;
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
    // 3. Беседы новой половины бота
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
