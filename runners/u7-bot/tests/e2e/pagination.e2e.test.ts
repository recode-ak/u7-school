import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from 'bun:test';
import { AppController } from '../../src/controllers/app/app-controller';
import { LearningController } from '../../src/controllers/learning/controller';
import { MentorController } from '../../src/controllers/mentor/controller';
import { StreamsController } from '../../src/controllers/streams/controller';
import type { U7BotActor } from '../../src/core/u7-bot-app-meta';
import { assertDialogResponseMarkdownSafe } from '../../src/legacy-ui';
import { LegacySchoolHub } from '../helpers/legacy-school-hub';
import type { TestApp } from '../helpers/test-app';
import { createTestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  screensNewFirst,
  type TestBotTransport,
} from '../helpers/test-bot-transport';

const SCHOOL_GROUP_URL = 'https://t.me/u7_school_group';

/**
 * E2E: Пагинация длинного контента (трек pagination, ФР-7).
 *
 * Листание — edit на месте (messageId исходного экрана не меняется, новых
 * сообщений не приходит), каждый ответ — assertDialogResponseMarkdownSafe.
 *
 * Сценарии:
 * - S03 «Программа курса»: поток «JS Core — Длинная программа» (24 проекта —
 *   фикстура e6e6…) — drill-down по проектам.
 */
describe('E2E: Пагинация (S03)', () => {
  let app: TestApp;
  let transport: TestBotTransport;
  let guest: U7BotActor;

  beforeAll(async () => {
    app = await createTestApp('e2e-pagination');
    const controllers = [
      new AppController(SCHOOL_GROUP_URL),
      new LegacySchoolHub(),
      new StreamsController(),
      new LearningController(),
      new MentorController(),
    ];
    transport = createTestBotTransport(app, controllers);
    guest = await app.userByTelegramId(1001);
  });

  beforeEach(() => {
    transport.reset();
    transport.dropSession(guest.user.view().telegramId);
  });

  afterAll(async () => {
    await app.cleanup();
  });

  // ── Внутренние хелперы ──

  /** Есть ли кнопка с меткой на последнем экране. */
  function hasButton(tgId: number, label: string): boolean {
    const screen = screensNewFirst(transport, tgId)[0];
    return (
      screen?.keyboard?.rows.flat().some((b) => b.text.includes(label)) ?? false
    );
  }

  /** Нажать кнопку по метке; ответ ассертится на валидность MarkdownV2. */
  async function press(tgId: number, label: string) {
    const response = await transport.press(tgId, label);
    assertDialogResponseMarkdownSafe(response);
    return response;
  }

  // ── S03: программа длинного потока (drill-down) ──

  test('S03: длинная программа — drill-down навигация по проектам', async () => {
    const tgId = guest.user.view().telegramId;
    await transport.handleStart(transport.makeBotContext(tgId));
    await press(tgId, 'Школа');
    await press(tgId, 'Потоки');
    const card = await press(tgId, 'JS Core — Длинная программа');
    expect(card.screen?.text).toContain('Длинная программа');

    const program = await press(tgId, 'Программа модуля');
    const programText = String(program.screen?.text ?? '');
    expect(programText).toContain('Программа модуля');
    expect(programText).toContain('Проект 01');

    // Переход в проект 01 через кнопку
    const projectScreen = await press(tgId, 'Проект 01');
    const projectText = String(projectScreen.screen?.text ?? '');
    expect(projectText).toContain('Проект 01');
    expect(hasButton(tgId, 'След. проект ▶️')).toBe(true);

    // Листание проектов
    const nextProject = await press(tgId, 'След. проект ▶️');
    expect(String(nextProject.screen?.text ?? '')).toContain('Проект 02');

    // Возврат к модулю
    const backToRoot = await press(tgId, 'Назад к модулю');
    expect(String(backToRoot.screen?.text ?? '')).toContain('Программа модуля');
  });
});
