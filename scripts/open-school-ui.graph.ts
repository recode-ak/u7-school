/**
 * Поставщики графа UI платформы: набор `openSchoolUi`, приложение
 * `openSchoolBot` в беседе Telegram и правила Telegram. Файлы канала —
 * относительным путём из раннера, как `test-preload.ts`.
 */
import { TEST_SCHOOL } from '@u7-scl/app';
import { OpenSchoolCodes, OpenSchoolUiSetDef } from '@u7-scl/ui';
import type { GraphProvider } from 'dmg-core/graph';
import {
  type ChatEntryPointSpec,
  ChatExamples,
  ChatGraphProvider,
} from 'dmg-ui/chat-ui';
import { UiGraphProvider } from 'dmg-ui/graph';
import { TELEGRAM_CAPABILITIES, TelegramGraphProvider } from 'dmg-ui/tg-bot';
import { OpenSchoolBotAppDef } from '../runners/u7-bot/src/ui/bot/open-school-bot.app';
import { OPEN_SCHOOL_COMMUNITY } from '../runners/u7-bot/src/ui/bot/open-school-bot.community';
import { OPEN_SCHOOL_BOT_ENTRY_POINTS } from '../runners/u7-bot/src/ui/bot/open-school-bot.const';
import { openSchoolBotViews } from '../runners/u7-bot/src/ui/bot/open-school-bot.views';

/** Примеры набора для CH-01: собираются до графа, `load` не зовут (D-UI-58). */
const examples = await ChatExamples.collect({
  set: OpenSchoolUiSetDef,
  codes: OpenSchoolCodes.of(TEST_SCHOOL),
});

/** Сборка поставщиков; точки входа подменяет сцена правил в тестах. */
type OpenSchoolUiGraphSpec = {
  readonly entryPoints?: readonly ChatEntryPointSpec[];
};

/** Поставщики графа UI платформы для входа графа и `arch:check`. */
export class OpenSchoolUiGraph {
  private constructor() {}

  /** Ядро UI, общая часть мессенджеров (с сообществом школы) и Telegram. */
  static providers({
    entryPoints = OPEN_SCHOOL_BOT_ENTRY_POINTS,
  }: OpenSchoolUiGraphSpec = {}): GraphProvider[] {
    return [
      new UiGraphProvider({
        set: OpenSchoolUiSetDef,
        apps: [OpenSchoolBotAppDef],
      }),
      new ChatGraphProvider({
        apps: [
          {
            app: OpenSchoolBotAppDef,
            views: openSchoolBotViews,
            capabilities: TELEGRAM_CAPABILITIES,
            entryPoints,
            community: OPEN_SCHOOL_COMMUNITY,
          },
        ],
        examples,
      }),
      new TelegramGraphProvider(),
    ];
  }
}
