import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from 'bun:test';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  CreateCourseWishUcDef,
  ListUserWishesUcDef,
  WishModuleDef,
} from '@u7-scl/domain/wish/contract';
import type { OperationRecord } from 'dmg-core/app';
import { AppController } from '../../src/controllers/app/app-controller';
import type { U7BotActor } from '../../src/core/u7-bot-app-meta';
import { U7BotController } from '../../src/core/u7-bot-controller';
import { U7BotUiStory } from '../../src/core/u7-bot-ui-story';
import type { BotSession, DialogResponse } from '../../src/legacy-ui';
import { md } from '../../src/shared/markdown';
import type { TestApp } from '../helpers/test-app';
import { createTestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  type TestBotTransport,
} from '../helpers/test-bot-transport';

/**
 * E2E: `requestId` вызова UC из `update_id` Telegram (D-56 пакета).
 *
 * - Повторная доставка апдейта (тот же `update_id`) — команда не исполняется
 *   второй раз: отсев повторов отдаёт сохранённый ответ, экран тот же.
 * - Вызовы UC одного апдейта связаны общим `correlationId = tg:<update_id>`.
 *
 * Полный контур: настоящий транспорт, uiApp, приложение и лог операций
 * (`<dbDir>/oplog`) — по нему видно, что исполнялось.
 */

const INSTANT_COURSE_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const SCHOOL_GROUP_URL = 'https://t.me/u7_school_group';

/** Story-зонд: один апдейт — два вызова UC модуля wish. */
class TwoCallsStory extends U7BotUiStory {
  readonly name = 'two-calls';

  override async handleCallback(
    _action: string,
    actor: U7BotActor,
    _session: BotSession,
  ): Promise<DialogResponse> {
    await this.dispatchUc(
      WishModuleDef,
      ListUserWishesUcDef.command({}),
      actor,
    );
    await this.dispatchUc(
      WishModuleDef,
      ListUserWishesUcDef.command({}),
      actor,
    );
    return this.screen(md`Готово`);
  }
}

/** Story-зонд: один апдейт — одно желание на курс (команда с побочным эффектом). */
class OneWishStory extends U7BotUiStory {
  readonly name = 'one-wish';

  override async handleCallback(
    _action: string,
    actor: U7BotActor,
    _session: BotSession,
  ): Promise<DialogResponse> {
    const result = await this.dispatchUc(
      WishModuleDef,
      CreateCourseWishUcDef.command({ courseId: INSTANT_COURSE_ID }),
      actor,
    );
    return this.screen(
      result.ok ? md`Желание зафиксировано` : md`Отказ: ${result.error.code}`,
    );
  }
}

class ProbeController extends U7BotController {
  readonly name = 'probe';
  protected override readonly stories = [
    new TwoCallsStory(),
    new OneWishStory(),
  ];
}

describe('Бот: requestId из update_id (e2e)', () => {
  let app: TestApp;
  let transport: TestBotTransport;
  let guest: U7BotActor;

  beforeAll(async () => {
    app = await createTestApp('update-replay-e2e');
    transport = createTestBotTransport(app, [
      new AppController(SCHOOL_GROUP_URL),
      new ProbeController(),
    ]);
    guest = await app.userByTelegramId(1001);
  });

  beforeEach(async () => {
    transport.reset();
    await transport.handleStart(
      transport.makeBotContext(guest.user.view().telegramId),
    );
  });

  afterAll(async () => {
    await app.cleanup();
  });

  /** Записи лога операций приложения. */
  async function oplog(): Promise<OperationRecord[]> {
    const dir = join(app.fixtures.dbDir, 'oplog');
    const files = await readdir(dir).catch(() => [] as string[]);
    const lines = await Promise.all(
      files.map(async (f) =>
        (await readFile(join(dir, f), 'utf8')).split('\n'),
      ),
    );
    return lines
      .flat()
      .filter((l) => l !== '')
      .map((l) => JSON.parse(l) as OperationRecord);
  }

  /** Записи UC модуля wish с именем `op`. */
  async function wishOps(op: string): Promise<OperationRecord[]> {
    return (await oplog()).filter((r) => r.module === 'wish' && r.op === op);
  }

  test('повтор апдейта после падения до сохранения сессии — UC не исполнен повторно, экран тот же', async () => {
    const first = await transport.pressRaw(
      guest.user.view().telegramId,
      'probe:one-wish:go',
    );
    expect(String(first.screen?.text)).toContain('зафиксировано');

    const repeated = await transport.redeliver({ sessionLost: true });

    expect(String(repeated.screen?.text)).toContain('зафиксировано');
    const runs = await wishOps('createCourseWish');
    expect(runs).toHaveLength(1);
    expect(runs[0]?.trace.cause).toMatchObject({
      kind: 'request',
      requestId: `tg:${transport.lastUpdateId}#1`,
    });
  });

  test('повтор апдейта со сменившимся экраном отклоняет транспорт — до UC не доходит', async () => {
    await transport.pressRaw(guest.user.view().telegramId, 'probe:one-wish:go');
    const before = (await oplog()).length;

    const repeated = await transport.redeliver();

    expect(repeated).toEqual({});
    expect(await oplog()).toHaveLength(before);
  });

  test('два UC одного апдейта — общий correlationId tg:<update_id>, свои requestId', async () => {
    await transport.pressRaw(
      guest.user.view().telegramId,
      'probe:two-calls:go',
    );
    const updateId = transport.lastUpdateId;

    const runs = (await wishOps('listUserWishes')).filter(
      (r) => r.trace.correlationId === `tg:${updateId}`,
    );

    expect(runs.map((r) => r.trace.cause)).toEqual([
      { kind: 'request', requestId: `tg:${updateId}#1` },
      { kind: 'request', requestId: `tg:${updateId}#2` },
    ]);
  });
});
