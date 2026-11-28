import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import {
  GetStudentProgressUcDef,
  MarkAbandonedUcDef,
  StreamModuleDef,
  StudentEvents,
} from '@u7-scl/domain/stream/contract';
import { expectOk, testTrace } from 'dmg-core/testing';
import { AppController } from '../../src/controllers/app/app-controller';
import { StreamsController } from '../../src/controllers/streams/controller';
import type { U7BotActor } from '../../src/core/u7-bot-app-meta';
import { envelopeOf } from '../helpers/envelope-of';
import { createTestApp, type TestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  type TestBotTransport,
} from '../helpers/test-bot-transport';

/**
 * E2E остатка старого механизма бездействия и ухода из учёбы:
 *   1) student.abandoned → мягкий кик из TG-группы потока (FR-6);
 *   2) chat_member left активного студента → ментору «покинул группу»,
 *      статус студента не меняется (FR-7);
 *   3) mark-abandoned (UC) → abandoned + мягкий кик (FR-6);
 *   4) chat_member left выбывшего студента → уведомления нет (FR-7);
 *   5) старые кнопки из прошлых сообщений (callback-сцены `inactivity`):
 *      самовыход и снятие — confirm → UC, отказы.
 *
 * Уведомления о бездействии и об уходе — `dmg-ui`, их сквозной сценарий —
 * `streams-inactivity.e2e.test.ts`; кик выполняет InactivityStory через
 * transport.kickFromGroup (ban + unban). Два describe — отдельные фикстуры
 * (сценарии 2–4 меняют статус студента).
 */

const STUDENT_TG = 1003; // «Студент» (active, поток e1e1e1e1)
const MENTOR_TG = 1004; // «Ментор» (ментор обоих потоков)

const STREAM2_ID = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
const STUDENT_F0 = 'f0f0f0f0-f0f0-f0f0-f0f0-f0f0f0f0f0f0';
const STUDENT_USER_ID = '33333333-3333-3333-3333-333333333333';
const GROUP2_ID = '-1002222222222';

interface Stand {
  app: TestApp;
  transport: TestBotTransport;
  student: U7BotActor;
  mentor: U7BotActor;
}

/** Стенд e2e: TestApp + TestBotTransport. */
async function createInactivityStand(tag: string): Promise<Stand> {
  const app = await createTestApp(tag);
  const transport = createTestBotTransport(app, [
    // Стори бездействия: kick из группы, уведомления о выбытии и завершении
    new StreamsController(),
  ]);
  const student = await app.userByTelegramId(STUDENT_TG);
  const mentor = await app.userByTelegramId(MENTOR_TG);

  return { app, transport, student, mentor };
}

/** Ждёт мягкого кика адресата (poll kickedMembers). */
async function waitKick(
  transport: TestBotTransport,
  telegramId: number,
  timeoutMs = 3000,
) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const found = transport.api.kickedMembers.find(
      (k) => k.telegramId === telegramId,
    );
    if (found) return found;
    await new Promise((r) => setTimeout(r, 20));
  }
  return undefined;
}

/** Публикует событие ухода из учёбы (подписчик — мягкий кик, FR-6). */
function publishAbandoned(app: TestApp): void {
  app.eventBus.publish(
    envelopeOf(
      StudentEvents.abandoned,
      {
        studentId: STUDENT_F0,
        userId: STUDENT_USER_ID,
        streamId: STREAM2_ID,
        who: 'self',
        cause: 'voluntary',
      },
      { aggregateId: STUDENT_F0 },
    ),
  );
}

// ═══ Контур A: кик из группы при уходе ═══

describe('E2E: кик из группы при уходе студента', () => {
  let stand: Stand;

  beforeAll(async () => {
    stand = await createInactivityStand('inactivity-kick');
  });

  afterAll(async () => {
    await stand.app.cleanup();
  });

  test('student.abandoned → мягкий кик из группы потока (FR-6)', async () => {
    const { app, transport } = stand;
    transport.reset();

    publishAbandoned(app);

    const kick = await waitKick(transport, STUDENT_TG);
    expect(kick).toBeDefined();
    expect(String(kick?.chatId)).toBe(GROUP2_ID);
    // Мягкость: ban на 60 секунд + мгновенный unban (можно вернуться)
    expect(kick?.unbanned).toBe(true);
  });
});

// ═══ Контур B: выход из группы + снятие ментором (FR-6/7) ═══

describe('E2E: выход из группы и снятие ментором', () => {
  let stand: Stand;

  beforeAll(async () => {
    stand = await createInactivityStand('inactivity-group-left');
  });

  afterAll(async () => {
    await stand.app.cleanup();
  });

  test('chat_member left активного студента → ментору «покинул группу», статус не меняется (FR-7)', async () => {
    const { app, transport, mentor } = stand;
    transport.reset();

    await transport.uiApp.handleMessengerEvent({
      kind: 'member_left',
      chatId: GROUP2_ID,
      user: { id: STUDENT_TG, firstName: 'Студент' },
    });

    const notice = await transport.waitForMessage(MENTOR_TG);
    expect(notice).toBeDefined();
    expect(notice).toContain('покинул группу');

    // Статус студента не изменился — решение об уходе принимают люди
    const record = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentProgressUcDef.command({ studentId: STUDENT_F0 }),
        mentor,
        testTrace(),
      ),
    ).student;
    expect(record.status).toBe('active');
  });

  test('mark-abandoned (UC) → abandoned + мягкий кик (FR-6)', async () => {
    const { app, transport, mentor } = stand;
    transport.reset();

    // UC напрямую (в бою — экран кандидата): снимает студента и публикует student.abandoned
    expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        MarkAbandonedUcDef.command({
          studentId: STUDENT_F0,
          streamId: STREAM2_ID,
          cause: 'inactivity',
        }),
        mentor,
        testTrace(),
      ),
    );

    // Студент abandoned в репозитории
    const record = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentProgressUcDef.command({ studentId: STUDENT_F0 }),
        mentor,
        testTrace(),
      ),
    ).student;
    expect(record.status).toBe('abandoned');

    // Мягкий кик из группы потока
    const kick = await waitKick(transport, STUDENT_TG);
    expect(kick).toBeDefined();
    expect(String(kick?.chatId)).toBe(GROUP2_ID);
    expect(kick?.unbanned).toBe(true);
  });

  test('chat_member left выбывшего студента → ментору уведомления нет (FR-7)', async () => {
    const { transport } = stand;
    transport.reset();

    await transport.uiApp.handleMessengerEvent({
      kind: 'member_left',
      chatId: GROUP2_ID,
      user: { id: STUDENT_TG, firstName: 'Студент' },
    });
    await new Promise((r) => setTimeout(r, 200));

    const noticed = transport.api.sentMessages.find(
      (m) => m.telegramId === MENTOR_TG,
    );
    // Студент уже abandoned — ментору «покинул группу» не приходит
    expect(noticed?.text ?? '').not.toContain('покинул группу');
  });
});

// ═══ Контур C: подтверждения ухода (callback-сцены стори inactivity) ═══

/** Студент и ментор, нужные сценам подтверждения (свои у каждого актора). */
const OLEG_TG = 1008; // «Олег» — запись f2f2 со статусом not_advanced
const OLEG_STUDENT_ID = 'f2f2f2f2-f2f2-f2f2-f2f2-f2f2f2f2f2f2';
const MARINA_STUDENT_ID = 'f1f1f1f1-f1f1-f1f1-f1f1-f1f1f1f1f1f1';

/** Стенд сцен подтверждения: экран `/start` имеет кнопки (AppController). */
async function createConfirmStand(tag: string): Promise<Stand> {
  const app = await createTestApp(tag);
  const transport = createTestBotTransport(app, [
    new AppController('https://t.me/u7_school_group'),
    new StreamsController(),
  ]);
  return {
    app,
    transport,
    student: await app.userByTelegramId(STUDENT_TG),
    mentor: await app.userByTelegramId(MENTOR_TG),
  };
}

describe('E2E: подтверждения ухода из учёбы (callback-сцены)', () => {
  let stand: Stand;
  let oleg: U7BotActor;

  beforeAll(async () => {
    // Свой стенд: `/start` даёт экран с кнопками (AppController — системные
    // и главное меню), по штампу которого крафтятся коды сцен подтверждения
    stand = await createConfirmStand('inactivity-confirms');
    oleg = await stand.app.userByTelegramId(OLEG_TG);
  });

  afterAll(async () => {
    await stand.app.cleanup();
  });

  test('P8-11: «⚠️ Снять с учёбы» → экран подтверждения с именем студента', async () => {
    const { transport } = stand;
    transport.reset();
    await transport.handleStart(transport.makeBotContext(MENTOR_TG));

    const response = await transport.pressRaw(
      MENTOR_TG,
      `stream:inactivity:mark-abandoned:${STUDENT_F0}`,
    );

    const text = String(response.screen?.text);
    expect(text).toContain('Снять студента *Андрей* с учёбы за бездействие?');
    expect(text).toContain('исключён из группы потока');
    const buttons = response.screen?.keyboard?.rows.flat() ?? [];
    expect(buttons.map((b) => b.text)).toEqual([
      '⚠️ Да, снять с учёбы',
      '❌ Отмена',
    ]);
    // Отмена возвращает в главное меню — это якорь, не действие стори
    expect(buttons[1]?.code).toBe('app:main-menu');
  });

  test('P8-12: «⚠️ Снять с учёбы» с недоступной записью → «Запись студента не найдена»', async () => {
    const { transport } = stand;
    transport.reset();
    await transport.handleStart(transport.makeBotContext(MENTOR_TG));

    const response = await transport.pressRaw(
      MENTOR_TG,
      `stream:inactivity:mark-abandoned:${crypto.randomUUID()}`,
    );

    expect(String(response.screen?.text)).toContain(
      '⚠️ Запись студента не найдена',
    );
    expect(response.screen?.keyboard).toBeUndefined();
  });

  test('P8-09: `drop-student-confirm` с недоступной записью → «Запись студента не найдена»', async () => {
    const { transport } = stand;
    transport.reset();
    await transport.handleStart(transport.makeBotContext(STUDENT_TG));

    const response = await transport.pressRaw(
      STUDENT_TG,
      `stream:inactivity:drop-student-confirm:${crypto.randomUUID()}`,
    );

    expect(String(response.screen?.text)).toContain(
      '⚠️ Запись студента не найдена',
    );
  });

  test('P8-10: `drop-student-confirm` с отказом UC (уже не учится) → warn-реплика вместо экрана', async () => {
    const { transport } = stand;
    transport.reset();
    await transport.handleStart(transport.makeBotContext(OLEG_TG));

    const response = await transport.pressRaw(
      OLEG_TG,
      `stream:inactivity:drop-student-confirm:${OLEG_STUDENT_ID}`,
    );

    // Намеренное отличие от v0.2.6 (там — общий экран ошибки): отказ UC
    // отдаётся репликой `ucErrorNotify` с текстом ошибки домена
    expect(response.screen).toBeUndefined();
    expect(response.notify?.kind).toBe('warn');
    expect(String(response.notify?.text)).toContain(
      'Нельзя снять студента с учёбы: он уже не учится',
    );
    // Запись олега не тронута — он по-прежнему not_advanced
    const olegRecord = expectOk(
      await stand.app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentProgressUcDef.command({ studentId: OLEG_STUDENT_ID }),
        oleg,
        testTrace(),
      ),
    ).student;
    expect(olegRecord.status).toBe('not_advanced');
  });

  test('P8-14: `mark-abandoned-confirm` с отказом UC → warn-реплика, снятия нет', async () => {
    const { transport, mentor } = stand;
    transport.reset();
    await transport.handleStart(transport.makeBotContext(MENTOR_TG));

    const response = await transport.pressRaw(
      MENTOR_TG,
      `stream:inactivity:mark-abandoned-confirm:${MARINA_STUDENT_ID}`,
    );

    expect(response.screen).toBeUndefined();
    expect(response.notify?.kind).toBe('warn');
    expect(String(response.notify?.text)).toContain(
      'Нельзя снять студента с учёбы: он уже не учится',
    );
    // Марина осталась advanced — статус не изменился
    const record = expectOk(
      await stand.app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentProgressUcDef.command({ studentId: MARINA_STUDENT_ID }),
        mentor,
        testTrace(),
      ),
    ).student;
    expect(record.status).toBe('advanced');
  });

  test('P8-16: callback невалидного вида внутри `inactivity` → «⚠️ Неизвестная команда»', async () => {
    const { transport } = stand;
    transport.reset();
    await transport.handleStart(transport.makeBotContext(STUDENT_TG));

    const response = await transport.pressRaw(
      STUDENT_TG,
      'stream:inactivity:xyz',
    );

    expect(String(response.screen?.text)).toContain('⚠️ Неизвестная команда');
  });

  test('самовыход по коду из старого сообщения: confirm по коду без исходной отправки', async () => {
    const { transport } = stand;
    transport.reset();
    await transport.handleStart(transport.makeBotContext(STUDENT_TG));

    // Сообщения с кнопкой в этом стенде нет: код пришёл из прошлой жизни
    // бота, `handleCallback` по-прежнему принимает его (трек `streams-dmg-ui`, Ф7)
    const confirm = await transport.pressRaw(
      STUDENT_TG,
      `stream:inactivity:drop-student:${STUDENT_F0}`,
    );

    expect(String(confirm.screen?.text)).toContain('Покинуть учёбу?');
    const cancel = confirm.screen?.keyboard?.rows
      .flat()
      .find((b) => b.text === '❌ Остаться');
    expect(cancel?.code).toBe('app:main-menu');

    // Отмена → главное меню (нажатие — отштампованной кнопкой)
    const menu = await transport.press(STUDENT_TG, 'Остаться');
    expect(String(menu.screen?.text)).toContain('Главное меню');
  });

  test('P8-08: самовыход целиком — confirm → прощание, статус abandoned', async () => {
    const { app, transport, student } = stand;
    transport.reset();
    await transport.handleStart(transport.makeBotContext(STUDENT_TG));

    // Шаг 1: код из старого сообщения → confirm
    const confirm = await transport.pressRaw(
      STUDENT_TG,
      `stream:inactivity:drop-student:${STUDENT_F0}`,
    );
    expect(String(confirm.screen?.text)).toContain('Покинуть учёбу?');

    // Шаг 2: «🚪 Да, покинуть» → прощание + UC drop-student
    const done = await transport.press(STUDENT_TG, 'Да, покинуть');
    expect(String(done.screen?.text)).toContain('Ты покинул учёбу');
    expect(String(done.screen?.text)).toContain('возвращайся');

    // Уведомление ментору — `dmg-ui` (streams-inactivity.e2e.test.ts)
    const record = expectOk(
      await app.apiApp.dispatch(
        StreamModuleDef,
        GetStudentProgressUcDef.command({ studentId: STUDENT_F0 }),
        student,
        testTrace(),
      ),
    ).student;
    expect(record.status).toBe('abandoned');
  });
});
