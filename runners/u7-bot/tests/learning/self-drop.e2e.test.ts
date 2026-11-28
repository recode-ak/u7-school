import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  GetStudentByUserUcDef,
  StreamModuleDef,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { AppController } from '../../src/controllers/app/app-controller';
import { LearningController } from '../../src/controllers/learning/controller';
import { StreamsController } from '../../src/controllers/streams/controller';
import type { U7BotActor } from '../../src/core/u7-bot-app-meta';
import type { TestApp } from '../helpers/test-app';
import { createTestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  type TestBotTransport,
} from '../helpers/test-bot-transport';

/**
 * E2E самовыхода из учёбы (FR-4, восстановление интерактивности после
 * [7034c7e]): кнопка «🚪 Покинуть учёбу» в меню хаба → confirm-диалог →
 * UC dropStudent → студент abandoned. Исключение из группы студентов по
 * событию `student.abandoned` — реакция `dmg-ui`, её сценарий —
 * `tests/e2e/streams-group.e2e.test.ts`.
 *
 * Фикстуры: студент tg 1003 → student f0f0f0f0 → поток e1e1e1e1
 * (active, TG-группа -1002222222222).
 */
describe('E2E: Самовыход из учёбы (learning/hub, FR-4)', () => {
  let app: TestApp;
  let transport: TestBotTransport;
  let student: U7BotActor;

  const SCHOOL_GROUP_URL = 'https://t.me/u7_school_group';

  beforeAll(async () => {
    app = await createTestApp('learning-self-drop-e2e');
    const streamController = new StreamsController();
    const learningController = new LearningController();
    const appController = new AppController(SCHOOL_GROUP_URL);
    transport = createTestBotTransport(app, [
      appController,
      streamController,
      learningController,
    ]);
    student = await app.userByTelegramId(1003);
  });

  afterAll(async () => {
    await app.cleanup();
  });

  test('сценарий из меню: Моя учёба → Покинуть учёбу → confirm → прощание', async () => {
    const tgId = student.user.view().telegramId;

    // 1. /start — главное меню, диалог открыт
    await transport.handleStart(transport.makeBotContext(tgId));

    // 2. «🎓 Моя учёба» — хаб
    const hubResp = await transport.press(tgId, 'Моя учёба');
    expect(String(hubResp.screen?.text)).toContain('Моя учёба');

    // 3. «🚪 Покинуть учёбу» — confirm-диалог
    const confirmResp = await transport.press(tgId, 'Покинуть учёбу');
    const confirmText = String(confirmResp.screen?.text);
    expect(confirmText).toContain('Покинуть учёбу');
    expect(confirmText).toContain('Прогресс сохранится');

    // 4. «🚪 Да, покинуть» — UC drop-student, реплика прощания
    const leaveResp = await transport.press(tgId, 'Да, покинуть');
    const leaveText = String(leaveResp.screen?.text);
    expect(leaveText).toContain('Ты покинул учёбу');

    // 5. Студент переведён в abandoned (проверка через домен)
    const studentAfter = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentByUserUcDef.command({ userId: student.user.uuid }),
        student,
        testTrace(),
      ),
    );
    expect(studentAfter.status).toBe('abandoned');
  });

  test('после самовыхода студент теряет кнопку «Моя учёба» в меню (нет живой записи)', async () => {
    // stream роль STUDENT не снимает: меню опирается на живую запись
    // студента (getActiveStudent), а не на роль
    const fresh = await app.userByTelegramId(student.user.view().telegramId);

    const menu = await transport.collectMainMenu(fresh);
    expect(menu.some((i) => i.text.includes('Моя учёба'))).toBe(false);
  });
});
