import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { StreamsController } from '@u7-scl/bot/streams/controller';
import { U7BotController } from '@u7-scl/bot/u7-bot-controller';
import type { U7BotUiStory } from '@u7-scl/bot/u7-bot-ui-story';
import type { MessengerEvent } from '@u7-scl/core/ui';
import { createTestApp, type TestApp } from '@u7-scl/test-helpers/test-app';
import {
  TestBotTransport,
  type TestBotTransport as Transport,
} from '@u7-scl/test-helpers/test-bot-transport';

/**
 * E2E событий групп (`chat_member` / `my_chat_member`) через транспорт —
 * как их доставляет main.ts после проводки Q-01/Q-02.
 *
 * Проверяется цепочка контроллеров: событие поглощается (`stop`) или идёт
 * дальше (`pass`). Наблюдаемость `stop`/`pass` даёт контроллер-шпион в конце
 * цепочки: он видит событие только после всех `pass`.
 *
 * Группа потока: уведомление ментору о неизвестном участнике (FR-7).
 * Группа сообщества школы (SUBSCRIBER, FR-7) — сигналы `dmg-ui`, мимо этой
 * цепочки: `runners/u7-bot/src/ui/bot/open-school-community-story.test.ts`.
 */

/** Группа потока «JS Core — Поток 2» (студент f0f0, ментор 1004). */
const STREAM2_GROUP_ID = '-1002222222222';
/** Чат, не привязанный ни к школе, ни к потоку. */
const FOREIGN_CHAT_ID = '-1007777777777';

const STUDENT_TG = 1003; // «Андрей», активный студент потока
const MENTOR_TG = 1004;
const OUTSIDER_TG = 100000011; // «Дмитрий» — есть в БД, но не студент потока

/**
 * Контроллер-шпион в конце цепочки: фиксирует события, дошедшие до него
 * (то есть все предыдущие контроллеры ответили не `stop`).
 */
class RecordingController extends U7BotController {
  readonly name = 'recording';
  protected override readonly stories: U7BotUiStory[] = [];
  readonly events: MessengerEvent[] = [];

  override async handleMessengerEvent(event: MessengerEvent): Promise<'pass'> {
    this.events.push(event);
    return 'pass';
  }
}

interface Stand {
  app: TestApp;
  transport: Transport;
  spy: RecordingController;
}

async function createGroupStand(tag: string): Promise<Stand> {
  const app = await createTestApp(tag);
  const spy = new RecordingController();
  const transport = new TestBotTransport(
    app.apiApp,
    (tgId) => app.userByTelegramId(tgId),
    [new StreamsController(), spy],
    { eventBus: app.eventBus, callers: app.callers },
  );
  return { app, transport, spy };
}

describe('E2E: события группы потока (ментору об участниках)', () => {
  let stand: Stand;

  beforeAll(async () => {
    stand = await createGroupStand('group-events-stream');
  });

  afterAll(async () => {
    await stand.app.cleanup();
  });

  test('P4-63: вступил участник вне активных студентов — ментору предупреждение, stop', async () => {
    const { transport, spy } = stand;
    spy.events.length = 0;
    transport.reset();

    await transport.chatMember({
      chatId: STREAM2_GROUP_ID,
      user: {
        id: OUTSIDER_TG,
        first_name: 'Дмитрий',
        username: 'dmitry',
      },
      oldStatus: 'left',
      newStatus: 'member',
    });

    const notice = await transport.waitForMessage(MENTOR_TG);
    expect(notice).toBeDefined();
    expect(notice).toContain(
      '⚠️ В группу «JS Core — Поток 2» вступил неизвестный участник',
    );
    expect(notice).toContain('Дмитрий \\(@dmitry\\)');
    expect(notice).toContain('Он не числится студентом этого потока');
    expect(spy.events).toEqual([]);
  });

  test('P4-64: вступил активный студент — уведомления нет, stop', async () => {
    const { transport, spy } = stand;
    spy.events.length = 0;
    transport.reset();

    await transport.chatMember({
      chatId: STREAM2_GROUP_ID,
      user: { id: STUDENT_TG, first_name: 'Андрей' },
      oldStatus: 'left',
      newStatus: 'member',
    });

    await new Promise((r) => setTimeout(r, 200));
    expect(transport.api.sentMessages).toEqual([]);
    expect(spy.events).toEqual([]);
  });

  test('P4-67: событие из чата, не привязанного к потоку — pass', async () => {
    const { transport, spy } = stand;
    spy.events.length = 0;
    transport.reset();

    await transport.chatMember({
      chatId: FOREIGN_CHAT_ID,
      user: { id: OUTSIDER_TG, first_name: 'Дмитрий' },
      oldStatus: 'left',
      newStatus: 'member',
    });

    // Контроллер потоков не нашёл поток → pass: событие идёт дальше по цепочке
    expect(spy.events).toHaveLength(1);
    expect(spy.events[0]?.chatId).toBe(FOREIGN_CHAT_ID);
    expect(transport.api.sentMessages).toEqual([]);
  });
});
