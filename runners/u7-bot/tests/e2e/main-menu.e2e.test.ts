import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from 'bun:test';
import { CourseBridgeController } from '../../src/bridge/course-bridge-controller';
import { Handoffs } from '../../src/bridge/handoffs';
import { AppController } from '../../src/controllers/app/app-controller';
import type { U7BotActor } from '../../src/core/u7-bot-app-meta';
import type { DialogResponse } from '../../src/legacy-ui';
import { LegacySchoolHub } from '../helpers/legacy-school-hub';
import type { TestApp } from '../helpers/test-app';
import { createTestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  type TestBotTransport,
} from '../helpers/test-bot-transport';

const SCHOOL_GROUP_URL = 'https://t.me/u7_school_group';

/** Администратор мира `core-education`. */
const ADMIN_TELEGRAM_ID = 1005;

/**
 * Интеграционные тесты: главное меню, /start, /help (домен app).
 * Сквозной путь: transport (штампы, сессии) → U7BotUiApp → контроллеры.
 *
 * Паттерн нажатий (контракт «Диалог и Экран»): коды кнопок берутся
 * отштампованными из Api-записи предыдущего экрана (:~seq36 — как реальный
 * клиент), а содержимое ответа ассертится по DialogResponse, захваченному
 * на границе uiApp (notify и screen разделены).
 */

describe('Главное меню (интеграционные)', () => {
  let app: TestApp;
  let transport: TestBotTransport;
  let guest: U7BotActor;
  let student: U7BotActor;
  let mentor: U7BotActor;

  beforeAll(async () => {
    app = await createTestApp('main-menu-int');
    const courseController = new CourseBridgeController(new Handoffs());
    const appController = new AppController(SCHOOL_GROUP_URL);
    transport = createTestBotTransport(app, [
      appController,
      new LegacySchoolHub(),
      courseController,
    ]);
    guest = await app.userByTelegramId(1001);
    student = await app.userByTelegramId(1003);
    mentor = await app.userByTelegramId(1004);
  });

  beforeEach(() => {
    transport.reset();
  });

  afterAll(async () => {
    await app.cleanup();
  });

  // ── Кнопка «Сообщество школы» ──

  test('в главном меню нет кнопки «Сообщество школы» (перенесена в хаб школы)', async () => {
    const menuGuest = await transport.collectMainMenu(guest);
    expect(menuGuest.some((i) => i.text === '💬 Сообщество школы')).toBe(false);

    const menuStudent = await transport.collectMainMenu(student);
    expect(menuStudent.some((i) => i.text === '💬 Сообщество школы')).toBe(
      false,
    );

    const menuMentor = await transport.collectMainMenu(mentor);
    expect(menuMentor.some((i) => i.text === '💬 Сообщество школы')).toBe(
      false,
    );
  });

  test('кнопка «Помощь» в конце меню (самый низкий приоритет)', async () => {
    const menu = await transport.collectMainMenu(guest);
    const last = menu[menu.length - 1]!;
    expect(last.text).toBe('❓ Помощь');
  });

  test('гость видит кнопку «Помощь» в главном меню', async () => {
    const menu = await transport.collectMainMenu(guest);
    const btn = menu.find((i) => i.text === '❓ Помощь');
    expect(btn).toBeDefined();
    expect(btn!.kind).toBe('callback');
    if (btn!.kind === 'callback') {
      expect(btn!.action).toBe('app:help');
    }
    expect(btn!.priority).toBe(100);
  });

  // ── /start: welcome-экран с клавиатурой меню ──

  test('/start возвращает приветствие с клавиатурой', async () => {
    const response = await transport.handleStart(
      transport.makeBotContext(guest.user.view().telegramId),
    );
    expect(response.screen?.text).toContain('Привет');
    expect(response.screen?.text).toContain('u7 schools');
    expect(response.screen?.text).toContain('Помощь');
    expect(response.screen?.keyboard).toBeDefined();
    expect(response.notify).toBeUndefined();
  });

  test('/start для ментора', async () => {
    const response = await transport.handleStart(
      transport.makeBotContext(mentor.user.view().telegramId),
    );
    expect(response.screen?.text).toContain('Привет');
    expect(response.screen?.keyboard).toBeDefined();
  });

  // ── Сырой код без штампа transport не пропускает (ФР-3, И2) ──

  test('нажатие сырым кодом (без штампа) не доезжает до uiApp', async () => {
    const tgId = guest.user.view().telegramId;
    await transport.handleStart(transport.makeBotContext(tgId));
    const before = transport.api.sentMessages.length;
    const response = await transport.handleCallback(
      transport.makeBotContext(tgId, { callbackData: 'app:main-menu' }),
    );

    // Пустой ответ (alert «экран устарел») — и ничего не отрендерено
    expect(response).toEqual({});
    expect(transport.api.sentMessages.length).toBe(before);
  });

  // ── В главном меню нет кнопки «Назад» ──

  test('в главном меню нет кнопки «Назад» (guest)', async () => {
    const menu = await transport.collectMainMenu(guest);
    expect(menu.some((i) => i.text.includes('Назад'))).toBe(false);
  });
});

// ══════════════════════════════════════════════════════════════════
// E2E системных сценариев приложения (P1-07, P1-11, P1-23):
// /help в активной стори, неизвестная команда,
// callback с неизвестным префиксом.
// ══════════════════════════════════════════════════════════════════

describe('E2E: системные команды приложения (app)', () => {
  let app: TestApp;
  let transport: TestBotTransport;
  let guest: U7BotActor;
  let student: U7BotActor;
  let admin: U7BotActor;

  beforeAll(async () => {
    app = await createTestApp('app-commands-e2e');
    // adminTelegramIds — как в бою (main.ts передаёт config.adminTelegramIds)
    const appController = new AppController(SCHOOL_GROUP_URL, [
      ADMIN_TELEGRAM_ID,
    ]);
    transport = createTestBotTransport(app, [
      appController,
      new LegacySchoolHub(),
    ]);
    guest = await app.userByTelegramId(1001);
    student = await app.userByTelegramId(1003);
    admin = await app.userByTelegramId(ADMIN_TELEGRAM_ID);
  });

  beforeEach(() => {
    transport.reset();
  });

  afterAll(async () => {
    await app.cleanup();
  });

  /** /start → «🏫 Школа»: диалог переключается на стори school/hub. */
  async function openSchoolHub(tgId: number): Promise<DialogResponse> {
    await transport.handleStart(transport.makeBotContext(tgId));
    const hub = await transport.press(tgId, 'Школа');
    expect(transport.dialogOf(tgId)?.path).toBe('school/hub');
    return hub;
  }

  test('P1-07: /help внутри активной стори — общий справочник (у базовой стори contextHelp = null)', async () => {
    const tgId = guest.user.view().telegramId;
    await openSchoolHub(tgId);

    const response = await transport.handleHelp(transport.makeBotContext(tgId));

    // Контекстной справки у school/hub нет → общий справочник из menuButtons
    expect(response.notify?.text).toContain('Как со мной работать?');
    expect(response.notify?.text).toContain('Школа');
    // Реплика, не экран: клавиатура прежнего экрана остаётся
    expect(response.screen).toBeUndefined();
  });

  test('P1-11: неизвестная команда — подсказка про /help', async () => {
    const tgId = guest.user.view().telegramId;
    await transport.handleStart(transport.makeBotContext(tgId));

    const response = await transport.handleCommand(
      transport.makeBotContext(tgId),
      '/foo',
    );

    expect(response.notify?.text).toContain('Неизвестная команда');
    expect(response.notify?.text).toContain('/help');
    expect(response.screen).toBeUndefined();
  });

  test('P1-23: callback app:* без системного кода — экран «⚠️ Неизвестная команда»', async () => {
    const tgId = guest.user.view().telegramId;

    // Каждый код — с экрана свежего меню (/start двигает seq: старый штамп мёртв)
    for (const raw of ['app:unknown-action', 'app:xyz']) {
      await transport.handleStart(transport.makeBotContext(tgId));
      const response = await transport.pressRaw(tgId, raw);
      expect(String(response.screen?.text)).toContain('Неизвестная команда');
    }
  });
});
