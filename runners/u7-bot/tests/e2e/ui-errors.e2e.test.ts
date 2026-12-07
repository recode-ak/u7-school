import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from 'bun:test';
import { U7BotController } from '../../src/core/u7-bot-controller';
import { U7BotUiStory } from '../../src/core/u7-bot-ui-story';
import {
  assertDialogResponseMarkdownSafe,
  type DialogResponse,
} from '../../src/legacy-ui';
import { md } from '../../src/shared/markdown';
import { Screen } from '../helpers/screen';
import { createTestApp, type TestApp } from '../helpers/test-app';
import {
  createTestBotTransport,
  type TestBotTransport,
} from '../helpers/test-bot-transport';

/**
 * E2E контракта ошибок UI-слоя (`bot-controller`, `bot-ui-story`):
 * экран ошибки вместо падения, экранирование MarkdownV2, кнопка выхода,
 * отсутствие утечки доменных деталей.
 *
 * Уровни:
 * - маршрутизация: неизвестный контроллер/стори (P8-24);
 * - команды: исключение стори в pipe + склейка `continue`-нотисов над
 *   ответом `stop` (P8-32);
 * - ввод: `errorNotify` поверх диалога, `awaitInput` сохраняется (P8-36)
 *   — стори-лаборатория в этом же файле.
 *
 * Статус сверки P8-24, P8-32, P8-36 в сценариях отмечен «≠ намеренно»: тесты
 * фиксируют НЫНЕШНЕЕ поведение платформы.
 */

const MARINA_TG = 1007;

/** Стори «уведомление»: продолжает pipe и оставляет notice. */
class LabNoticeStory extends U7BotUiStory {
  override readonly name = 'notice';

  override async handleCallback(): Promise<DialogResponse> {
    return {};
  }

  override async handleCommand(
    update: Parameters<U7BotUiStory['handleCommand']>[0],
  ) {
    if (update.command !== 'explode') return { reaction: 'pass' as const };
    return {
      reaction: 'continue' as const,
      notice: md`Уведомление перед падением`,
    };
  }
}

/** Стори «падение»: исключение в pipe-команде (P8-32). */
class LabExplodeStory extends U7BotUiStory {
  override readonly name = 'explode';

  override async handleCallback(): Promise<DialogResponse> {
    return {};
  }

  override async handleCommand(
    update: Parameters<U7BotUiStory['handleCommand']>[0],
  ) {
    if (update.command !== 'explode') return { reaction: 'pass' as const };
    throw new Error('lab: исключение в стори');
  }
}

/** Стори «ввод»: ловит своё исключение и отдаёт `errorNotify` (P8-36). */
class LabFallStory extends U7BotUiStory {
  override readonly name = 'fall';

  override async handleCallback(action: string): Promise<DialogResponse> {
    if (action !== 'open') return {};
    return {
      ...this.screen(
        md`Лаборатория ошибок`,
        this.kb([[this.btn('Открыть ввод', 'lab:fall:ask')]]),
      ),
      awaitInput: { context: {} },
    };
  }

  override async handleMessage(): Promise<DialogResponse> {
    try {
      throw new Error('lab: падение при вводе');
    } catch (err) {
      return this.errorNotify(err);
    }
  }
}

/** Контроллер-лаборатория: единственный источник ошибок теста. */
class LabController extends U7BotController {
  override readonly name = 'lab';
  protected override readonly stories: U7BotUiStory[] = [
    new LabNoticeStory(),
    new LabExplodeStory(),
    new LabFallStory(),
  ];
}

describe('E2E: экраны ошибок UI-слоя (F-33)', () => {
  let app: TestApp;
  let transport: TestBotTransport;

  beforeAll(async () => {
    app = await createTestApp('e2e-ui-errors');
    transport = createTestBotTransport(app, [new LabController()]);
  });

  beforeEach(() => {
    transport.reset();
    transport.dropSession(MARINA_TG);
  });

  afterAll(async () => {
    await app.cleanup();
  });

  // ── Хелперы ──

  const ctx = (
    tgId: number,
    opts: { callbackData?: string; text?: string } = {},
  ) => transport.makeBotContext(tgId, opts);

  const textOf = (response: { screen?: { text: unknown } }): string =>
    String(response.screen?.text ?? '');

  const startMenu = () => transport.handleStart(ctx(MARINA_TG));

  // ── Маршрутизация ──

  test('P8-24: кнопка с несуществующим префиксом контроллера — «Неизвестная команда»', async () => {
    await startMenu();

    const response = await transport.pressRaw(MARINA_TG, 'ghost:hub:open');

    expect(textOf(response)).toContain('Неизвестная команда');
    assertDialogResponseMarkdownSafe(response);
  });

  // ── Команды ──

  test('P8-32: исключение стори в pipe — экран ошибки вместо падения', async () => {
    await startMenu();

    const response = await transport.handleCommand(ctx(MARINA_TG), '/explode');

    expect(String(response.screen?.text)).toContain(
      'Произошла внутренняя ошибка',
    );
    expect(Screen.of(response).texts()).toContain('⬅️ Меню');
    assertDialogResponseMarkdownSafe(response);
  });

  test('P8-32: continue-нотисы склеиваются над ответом stop', async () => {
    // F-4D: ответ `handleError` из `catch` контроллера — тоже через
    // `#withNotices` (прежде нотисы пропадали).
    await startMenu();

    const response = await transport.handleCommand(ctx(MARINA_TG), '/explode');

    expect(String(response.notify?.text)).toContain(
      'Уведомление перед падением',
    );
    // Нотис — над экраном ошибки, экран не подменяется
    expect(String(response.screen?.text)).toContain(
      'Произошла внутренняя ошибка',
    );
  });

  // ── Ошибка без экрана ──

  test('P8-36: errorNotify при вводе — warn поверх диалога, ввод сохраняется', async () => {
    await startMenu();
    const opened = await transport.pressRaw(MARINA_TG, 'lab:fall:open');
    expect(textOf(opened)).toContain('Лаборатория ошибок');
    expect(transport.dialogOf(MARINA_TG)?.input).toBeDefined();

    const failed = await transport.handleMessage(
      ctx(MARINA_TG, { text: 'данные' }),
    );

    expect(failed.notify?.kind).toBe('warn');
    expect(String(failed.notify?.text)).toContain('Произошла ошибка');
    expect(failed.screen).toBeUndefined();
    expect(transport.dialogOf(MARINA_TG)?.input).toBeDefined();
  });
});
